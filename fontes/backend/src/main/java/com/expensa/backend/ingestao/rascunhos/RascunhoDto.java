package com.expensa.backend.ingestao.rascunhos;

import com.expensa.backend.comum.tempo.FusoHorario;
import com.expensa.backend.ingestao.RascunhoEntity;
import com.expensa.backend.transacao.enums.FormaPagamentoEnum;
import java.math.BigDecimal;
import java.time.OffsetDateTime;

/**
 * O que a IA leu da mensagem, para o usuário revisar ("Confirmar despesa"). Como o
 * {@code rascunhoSchema} do front: o que a IA não soube vem {@code null}, com a
 * chave presente.
 */
public record RascunhoDto(
        Long id,
        String transcricao,
        BigDecimal valor,
        String descricao,
        CategoriaResumo categoria,
        FormaPagamentoEnum formaPagamento,
        String conta,
        OffsetDateTime dataHora,
        BigDecimal confianca,
        Integer duracaoAudioSegundos) {

    public record CategoriaResumo(Long id, String nome) {
    }

    /** Chame dentro de uma transação, com mensagem e categoria carregadas. */
    public static RascunhoDto de(RascunhoEntity rascunho) {
        var categoria = rascunho.getCategoria();
        return new RascunhoDto(
                rascunho.getId(),
                rascunho.getTranscricao(),
                rascunho.getValor(),
                rascunho.getDescricao(),
                categoria == null ? null : new CategoriaResumo(categoria.getId(), categoria.getNome()),
                rascunho.getFormaPagamento(),
                rascunho.getConta(),
                rascunho.getDataHora().atZone(FusoHorario.BRASIL).toOffsetDateTime(),
                rascunho.getConfianca(),
                rascunho.getMensagem().getDuracaoAudioSegundos());
    }
}
