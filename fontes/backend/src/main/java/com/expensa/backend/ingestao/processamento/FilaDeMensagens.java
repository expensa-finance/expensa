package com.expensa.backend.ingestao.processamento;

import lombok.RequiredArgsConstructor;
import org.jobrunr.scheduling.JobRequestScheduler;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/**
 * Põe a mensagem na fila. Chame **depois** do commit e **fora** de qualquer
 * transação: o worker só enxerga a mensagem depois do commit, e o JobRunr pega a
 * própria conexão do pool para gravar o job. Dentro de uma transação, cada envio
 * seguraria duas conexões ao mesmo tempo, e envios simultâneos esgotariam o pool.
 *
 * <p>Se falhar aqui, a mensagem fica em {@code PROCESSANDO} e a
 * {@link LimpezaDeMensagens} a encerra como erro.
 */
@Component
@RequiredArgsConstructor
public class FilaDeMensagens {

    private final JobRequestScheduler fila;

    public void enfileirar(Long mensagemId, Long usuarioId) {
        if (TransactionSynchronizationManager.isActualTransactionActive()) {
            throw new IllegalStateException("Enfileire fora da transação, depois do commit.");
        }
        fila.enqueue(new ProcessarMensagemRequest(mensagemId, usuarioId));
    }
}
