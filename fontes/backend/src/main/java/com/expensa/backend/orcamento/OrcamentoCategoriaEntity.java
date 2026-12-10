package com.expensa.backend.orcamento;

import com.expensa.backend.categoria.CategoriaEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.YearMonth;
import java.util.Objects;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** Limite de gastos de uma categoria num mês. Não depende de existir meta global. */
@Entity
@Table(name = "orcamento_categoria")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class OrcamentoCategoriaEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "usuario_id", nullable = false, updatable = false)
    private Long usuarioId;

    @Convert(converter = MesConverter.class)
    @Column(nullable = false, updatable = false)
    private YearMonth mes;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "categoria_id", nullable = false, updatable = false)
    private CategoriaEntity categoria;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal limite;

    @Column(name = "criado_em", nullable = false, updatable = false)
    private Instant criadoEm;

    @Column(name = "atualizado_em", nullable = false)
    private Instant atualizadoEm;

    /** Recusa categoria de outro usuário: o banco não consegue checar isso sozinho. */
    public OrcamentoCategoriaEntity(Long usuarioId, YearMonth mes, CategoriaEntity categoria, BigDecimal limite) {
        this.usuarioId = Objects.requireNonNull(usuarioId);
        this.mes = Objects.requireNonNull(mes);
        Objects.requireNonNull(categoria);
        if (!categoria.podeSerUsadaPor(usuarioId)) {
            throw new IllegalArgumentException("Categoria " + categoria.getId() + " não pertence ao usuário");
        }
        this.categoria = categoria;
        setLimite(limite);
    }

    public void setLimite(BigDecimal limite) {
        if (limite == null || limite.signum() <= 0) {
            throw new IllegalArgumentException("O limite precisa ser maior que zero");
        }
        // Escala 2, como a coluna: sem isso, a resposta do PUT sai "600.5" em vez de "600.50".
        // O DTO já recusa mais de duas casas, então não há arredondamento.
        this.limite = limite.setScale(2, RoundingMode.UNNECESSARY);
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
