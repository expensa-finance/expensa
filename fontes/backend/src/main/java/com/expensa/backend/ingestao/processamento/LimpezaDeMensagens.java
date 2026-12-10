package com.expensa.backend.ingestao.processamento;

import com.expensa.backend.ingestao.RascunhoRepository;
import com.expensa.backend.mensagem.AnexoRepository;
import com.expensa.backend.mensagem.MensagemEntity;
import com.expensa.backend.mensagem.MensagemRepository;
import com.expensa.backend.mensagem.enums.StatusMensagemEnum;
import java.time.Clock;
import java.time.Duration;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jobrunr.jobs.annotations.Job;
import org.jobrunr.jobs.annotations.Recurring;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Rotinas da fila (JobRunr, no worker):
 * <ul>
 *   <li>rascunho esquecido (quem sai da tela sem confirmar nem descartar) é apagado
 *       depois de {@link #VALIDADE_DO_RASCUNHO};
 *   <li>mensagem presa em {@code PROCESSANDO} por mais de {@link #LIMITE_DE_PROCESSAMENTO}
 *       vira {@code ERRO}, para o front parar de esperar.
 * </ul>
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class LimpezaDeMensagens {

    static final Duration VALIDADE_DO_RASCUNHO = Duration.ofDays(7);
    static final Duration LIMITE_DE_PROCESSAMENTO = Duration.ofMinutes(10);
    static final String ERRO_DE_DEMORA = "Demorou demais para processar. Tente de novo.";

    private final MensagemRepository mensagens;
    private final RascunhoRepository rascunhos;
    private final AnexoRepository anexos;
    private final Clock relogio;

    @Recurring(id = "expirar-rascunhos", cron = "0 * * * *")
    @Job(name = "Expirar rascunhos esquecidos")
    @Transactional
    public void expirarRascunhos() {
        var antigas = mensagens.findTop500ByStatusAndAtualizadoEmBefore(
                StatusMensagemEnum.RASCUNHO, relogio.instant().minus(VALIDADE_DO_RASCUNHO));
        for (MensagemEntity mensagem : antigas) {
            rascunhos.findByMensagemIdAndUsuarioId(mensagem.getId(), mensagem.getUsuarioId())
                    .ifPresent(rascunhos::delete);
        }
        rascunhos.flush();
        // O anexo sai junto (on delete cascade na migration V9).
        mensagens.deleteAll(antigas);
        if (!antigas.isEmpty()) {
            log.info("{} rascunhos esquecidos apagados", antigas.size());
        }
    }

    @Recurring(id = "encerrar-mensagens-presas", cron = "*/5 * * * *")
    @Job(name = "Encerrar mensagens presas em PROCESSANDO")
    @Transactional
    public void encerrarPresas() {
        var presas = mensagens.findTop500ByStatusAndAtualizadoEmBefore(
                StatusMensagemEnum.PROCESSANDO, relogio.instant().minus(LIMITE_DE_PROCESSAMENTO));
        for (MensagemEntity mensagem : presas) {
            mensagem.marcarErro(ERRO_DE_DEMORA);
            anexos.deleteByMensagemIdAndUsuarioId(mensagem.getId(), mensagem.getUsuarioId());
        }
        if (!presas.isEmpty()) {
            log.warn("{} mensagens presas em PROCESSANDO marcadas como ERRO", presas.size());
        }
    }
}
