package com.expensa.backend.mensagem;

import com.expensa.backend.mensagem.enums.StatusMensagemEnum;
import com.expensa.backend.mensagem.enums.TipoMensagemEnum;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.Objects;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * O que o usuário mandou para registrar um gasto. Vira um job na fila; o worker chama a
 * IA e grava um {@code RascunhoEntity}. As mudanças de status passam pelos métodos abaixo, que
 * mantêm as mesmas regras dos CHECKs da migration V3.
 */
@Entity
@Table(name = "mensagem")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class MensagemEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "usuario_id", nullable = false, updatable = false)
    private Long usuarioId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, updatable = false, length = 10)
    private TipoMensagemEnum tipo;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 12)
    private StatusMensagemEnum status;

    /** Só nas mensagens de texto. */
    @Column(updatable = false, length = 2000)
    private String texto;

    /** Só nas de áudio, medida pelo servidor. */
    @Column(name = "duracao_audio_segundos")
    private Integer duracaoAudioSegundos;

    /** Motivo em pt-BR quando o status é ERRO. */
    @Column(length = 255)
    private String erro;

    @Column(name = "criado_em", nullable = false, updatable = false)
    private Instant criadoEm;

    @Column(name = "atualizado_em", nullable = false)
    private Instant atualizadoEm;

    private MensagemEntity(Long usuarioId, TipoMensagemEnum tipo, String texto) {
        this.usuarioId = Objects.requireNonNull(usuarioId);
        this.tipo = Objects.requireNonNull(tipo);
        this.texto = texto;
        this.status = StatusMensagemEnum.PROCESSANDO;
    }

    public static MensagemEntity deTexto(Long usuarioId, String texto) {
        return new MensagemEntity(usuarioId, TipoMensagemEnum.TEXTO, Objects.requireNonNull(texto));
    }

    public static MensagemEntity deAudio(Long usuarioId, int duracaoSegundos) {
        if (duracaoSegundos < 0) {
            throw new IllegalArgumentException("Duração negativa");
        }
        var mensagem = new MensagemEntity(usuarioId, TipoMensagemEnum.AUDIO, null);
        mensagem.duracaoAudioSegundos = duracaoSegundos;
        return mensagem;
    }

    public static MensagemEntity deFoto(Long usuarioId) {
        return new MensagemEntity(usuarioId, TipoMensagemEnum.FOTO, null);
    }

    public static MensagemEntity dePdf(Long usuarioId) {
        return new MensagemEntity(usuarioId, TipoMensagemEnum.PDF, null);
    }

    public boolean estaEm(StatusMensagemEnum esperado) {
        return status == esperado;
    }

    public void marcarRascunho() {
        exigirStatus(StatusMensagemEnum.PROCESSANDO);
        status = StatusMensagemEnum.RASCUNHO;
    }

    /** @param motivo texto para o usuário, em pt-BR. Nunca o erro cru do provedor de IA. */
    public void marcarErro(String motivo) {
        exigirStatus(StatusMensagemEnum.PROCESSANDO);
        status = StatusMensagemEnum.ERRO;
        erro = Objects.requireNonNull(motivo);
    }

    public void marcarConfirmada() {
        exigirStatus(StatusMensagemEnum.RASCUNHO);
        status = StatusMensagemEnum.CONFIRMADA;
    }

    private void exigirStatus(StatusMensagemEnum esperado) {
        if (status != esperado) {
            throw new IllegalStateException("Mensagem " + id + " está em " + status + ", esperado " + esperado);
        }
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
