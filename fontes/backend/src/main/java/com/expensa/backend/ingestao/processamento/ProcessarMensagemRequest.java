package com.expensa.backend.ingestao.processamento;

import org.jobrunr.jobs.lambdas.JobRequest;

/**
 * Job da fila (JobRunr, no Postgres): ler uma mensagem e gravar o rascunho. Leva o
 * {@code usuarioId} junto, e o worker só busca a mensagem com ele.
 */
public record ProcessarMensagemRequest(Long mensagemId, Long usuarioId) implements JobRequest {

    @Override
    public Class<ProcessarMensagemJob> getJobRequestHandler() {
        return ProcessarMensagemJob.class;
    }
}
