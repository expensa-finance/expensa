package com.expensa.backend.transacao;

import com.expensa.backend.categoria.CategoriaEntity;
import com.expensa.backend.comum.texto.TextoDeBusca;
import com.expensa.backend.mensagem.MensagemEntity;
import com.expensa.backend.transacao.enums.FormaPagamentoEnum;
import com.expensa.backend.transacao.enums.OrigemEnum;
import com.expensa.backend.transacao.enums.TipoTransacaoEnum;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.Objects;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Lançamento confirmado (no design, uma "despesa"). */
@Entity
@Table(name = "transacao")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class TransacaoEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "usuario_id", nullable = false, updatable = false)
    private Long usuarioId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "categoria_id", nullable = false)
    private CategoriaEntity categoria;

    /** Nulo quando o lançamento foi digitado. A duração do áudio sai daqui. */
    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "mensagem_id", updatable = false, unique = true)
    private MensagemEntity mensagem;

    @Setter
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private TipoTransacaoEnum tipo;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal valor;

    @Column(nullable = false, length = 140)
    private String descricao;

    /** {@link #descricao} sem acento e em minúsculas, para a busca. Muda junto com ela. */
    @Column(name = "descricao_busca", nullable = false, length = 140)
    private String descricaoBusca;

    @Setter
    @Enumerated(EnumType.STRING)
    @Column(name = "forma_pagamento", length = 10)
    private FormaPagamentoEnum formaPagamento;

    @Setter
    @Column(length = 60)
    private String conta;

    @Setter
    @Column(name = "data_hora", nullable = false)
    private Instant dataHora;

    /** Derivada da mensagem no construtor, para não divergir dela. */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, updatable = false, length = 10)
    private OrigemEnum origem;

    @Column(name = "criado_em", nullable = false, updatable = false)
    private Instant criadoEm;

    @Column(name = "atualizado_em", nullable = false)
    private Instant atualizadoEm;

    /**
     * @param mensagem a mensagem de origem, ou nulo para lançamento manual. Precisa ser
     *     do mesmo usuário (a FK composta da migration V4 também garante isso).
     */
    public TransacaoEntity(
            Long usuarioId,
            MensagemEntity mensagem,
            CategoriaEntity categoria,
            TipoTransacaoEnum tipo,
            BigDecimal valor,
            String descricao,
            Instant dataHora) {
        this.usuarioId = Objects.requireNonNull(usuarioId);
        if (mensagem != null && !usuarioId.equals(mensagem.getUsuarioId())) {
            throw new IllegalArgumentException("Mensagem " + mensagem.getId() + " não pertence ao usuário");
        }
        this.mensagem = mensagem;
        this.origem = mensagem == null ? OrigemEnum.MANUAL : OrigemEnum.de(mensagem.getTipo());
        setCategoria(categoria);
        this.tipo = Objects.requireNonNull(tipo);
        setValor(valor);
        setDescricao(descricao);
        this.dataHora = Objects.requireNonNull(dataHora);
    }

    /** Recusa categoria de outro usuário: o banco não consegue checar isso sozinho. */
    public void setCategoria(CategoriaEntity categoria) {
        Objects.requireNonNull(categoria);
        if (!categoria.podeSerUsadaPor(usuarioId)) {
            throw new IllegalArgumentException("Categoria " + categoria.getId() + " não pertence ao usuário");
        }
        this.categoria = categoria;
    }

    public void setDescricao(String descricao) {
        this.descricao = Objects.requireNonNull(descricao);
        this.descricaoBusca = TextoDeBusca.normalizar(descricao);
    }

    public void setValor(BigDecimal valor) {
        if (valor == null || valor.signum() <= 0) {
            throw new IllegalArgumentException("O valor precisa ser maior que zero");
        }
        // Escala 2, como a coluna: a resposta do confirmar sai "18.00", igual ao GET.
        // Quem grava (o DTO de confirmar e o job) já garante no máximo duas casas.
        this.valor = valor.setScale(2, RoundingMode.UNNECESSARY);
    }

    @PrePersist
    void aoCriar() {
        criadoEm = Instant.now();
        atualizadoEm = criadoEm;
    }

    @PreUpdate
    void aoAtualizar() {
        atualizadoEm = Instant.now();
    }
}
