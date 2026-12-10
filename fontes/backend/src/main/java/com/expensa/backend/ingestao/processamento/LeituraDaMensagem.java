package com.expensa.backend.ingestao.processamento;

import com.expensa.backend.transacao.enums.FormaPagamentoEnum;
import java.math.BigDecimal;
import java.time.Instant;

/**
 * O que o processador entendeu. Tudo pode vir nulo (não soube). Os valores são
 * conferidos de novo antes de virar rascunho ({@link ProcessarMensagemJob}).
 */
public record LeituraDaMensagem(
        String transcricao,
        BigDecimal valor,
        String descricao,
        Long categoriaId,
        FormaPagamentoEnum formaPagamento,
        String conta,
        Instant dataHora,
        BigDecimal confianca) {
}
