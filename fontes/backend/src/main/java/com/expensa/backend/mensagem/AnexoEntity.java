package com.expensa.backend.mensagem;

import com.expensa.backend.mensagem.enums.FormatoDeAudioEnum;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.Objects;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** Arquivo de uma mensagem (o áudio). Só é lido pelo processamento. */
@Entity
@Table(name = "anexo")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class AnexoEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "usuario_id", nullable = false, updatable = false)
    private Long usuarioId;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "mensagem_id", nullable = false, updatable = false, unique = true)
    private MensagemEntity mensagem;

    @Column(name = "mime_type", nullable = false, updatable = false, length = 40)
    private String mimeType;

    @Column(name = "tamanho_bytes", nullable = false, updatable = false)
    private int tamanhoBytes;

    @Column(nullable = false, updatable = false)
    private byte[] conteudo;

    @Column(name = "criado_em", nullable = false, updatable = false)
    private Instant criadoEm;

    /** O dono do anexo é sempre o dono da mensagem. */
    public AnexoEntity(MensagemEntity mensagem, FormatoDeAudioEnum formato, byte[] conteudo) {
        this.mensagem = Objects.requireNonNull(mensagem);
        this.usuarioId = mensagem.getUsuarioId();
        this.mimeType = formato.mimeType();
        this.conteudo = Objects.requireNonNull(conteudo);
        this.tamanhoBytes = conteudo.length;
    }

    @PrePersist
    void aoCriar() {
        criadoEm = Instant.now();
    }
}
