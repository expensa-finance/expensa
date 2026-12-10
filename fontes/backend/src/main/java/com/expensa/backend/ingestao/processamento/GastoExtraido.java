package com.expensa.backend.ingestao.processamento;

import java.math.BigDecimal;

/**
 * JSON que o modelo de chat devolve. Tudo pode vir nulo: o que a mensagem não
 * disse não é inventado. O job confere de novo antes de gravar o rascunho.
 */
record GastoExtraido(
        BigDecimal valor,
        String descricao,
        String categoria,
        String formaPagamento,
        String conta,
        String dataHora,
        BigDecimal confianca) {
}
