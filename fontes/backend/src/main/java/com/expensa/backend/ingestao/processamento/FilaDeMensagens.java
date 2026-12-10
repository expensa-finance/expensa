package com.expensa.backend.ingestao.processamento;

import lombok.RequiredArgsConstructor;
import org.jobrunr.scheduling.JobRequestScheduler;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

/** Põe a mensagem na fila só depois do commit: antes disso, o worker não a enxergaria. */
@Component
@RequiredArgsConstructor
class FilaDeMensagens {

    private final JobRequestScheduler fila;

    @TransactionalEventListener
    void aoReceber(MensagemRecebidaEvent evento) {
        fila.enqueue(new ProcessarMensagemRequest(evento.mensagemId(), evento.usuarioId()));
    }
}
