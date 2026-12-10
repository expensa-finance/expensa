package com.expensa.backend.ingestao;

import com.expensa.backend.categoria.CategoriaEntity;
import com.expensa.backend.mensagem.MensagemEntity;
import com.expensa.backend.transacao.enums.FormaPagamentoEnum;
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
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.Objects;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * O que a IA extraiu de uma {@link MensagemEntity}, à espera da confirmação do usuário.
 * A IA nunca grava em transacao: só cria rascunho. Campos que ela não leu ficam nulos.
 */
@Entity
@Table(name = "rascunho")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class RascunhoEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "usuario_id", nullable = false, updatable = false)
    private Long usuarioId;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "mensagem_id", nullable = false, updatable = false, unique = true)
    private MensagemEntity mensagem;

    @Setter
    @Column(length = 2000)
    private String transcricao;

    @Setter
    @Column(precision = 12, scale = 2)
    private BigDecimal valor;

    @Setter
    @Column(length = 140)
    private String descricao;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "categoria_id")
    private CategoriaEntity categoria;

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

    /** De 0 a 1. */
    @Setter
    @Column(precision = 3, scale = 2)
    private BigDecimal confianca;

    @Column(name = "criado_em", nullable = false, updatable = false)
    private Instant criadoEm;

    /** O dono do rascunho é sempre o dono da mensagem. */
    public RascunhoEntity(MensagemEntity mensagem, Instant dataHora) {
        this.mensagem = Objects.requireNonNull(mensagem);
        this.usuarioId = mensagem.getUsuarioId();
        this.dataHora = Objects.requireNonNull(dataHora);
    }

    /** Aceita nulo (a IA não soube) e recusa categoria de outro usuário. */
    public void setCategoria(CategoriaEntity categoria) {
        if (categoria != null && !categoria.podeSerUsadaPor(usuarioId)) {
            throw new IllegalArgumentException("Categoria " + categoria.getId() + " não pertence ao usuário");
        }
        this.categoria = categoria;
    }

    @PrePersist
    void aoCriar() {
        criadoEm = Instant.now();
    }
}
