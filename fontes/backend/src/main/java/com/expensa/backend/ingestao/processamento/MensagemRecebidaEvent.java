package com.expensa.backend.ingestao.processamento;

/**
 * Publicado quando uma mensagem nova é gravada. A fila só recebe o job depois do
 * commit, para o worker nunca procurar uma mensagem que ainda não existe.
 */
public record MensagemRecebidaEvent(Long mensagemId, Long usuarioId) {
}
