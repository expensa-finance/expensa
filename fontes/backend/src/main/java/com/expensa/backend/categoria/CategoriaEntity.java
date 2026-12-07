package com.expensa.backend.categoria;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.Objects;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Categoria de lançamento. As padrão (usuario_id nulo) vêm da migration V2 e valem
 * para todos; as criadas pelo usuário só ele vê.
 */
@Entity
@Table(name = "categoria")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class CategoriaEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Nulo nas categorias padrão. */
    @Column(name = "usuario_id", updatable = false)
    private Long usuarioId;

    @Setter
    @Column(nullable = false, length = 50)
    private String nome;

    @Column(name = "criado_em", nullable = false, updatable = false)
    private Instant criadoEm;

    /** CategoriaEntity do usuário. As padrão só são criadas por migration. */
    public CategoriaEntity(Long usuarioId, String nome) {
        this.usuarioId = Objects.requireNonNull(usuarioId);
        this.nome = Objects.requireNonNull(nome);
    }

    public boolean isPadrao() {
        return usuarioId == null;
    }

    /** O usuário pode usar as categorias padrão e as dele, nunca as de outra pessoa. */
    public boolean podeSerUsadaPor(Long usuarioId) {
        return isPadrao() || this.usuarioId.equals(usuarioId);
    }

    @PrePersist
    void aoCriar() {
        criadoEm = Instant.now();
    }
}
