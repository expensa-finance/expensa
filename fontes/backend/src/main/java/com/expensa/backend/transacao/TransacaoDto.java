package com.expensa.backend.transacao;

import com.expensa.backend.comum.tempo.FusoHorario;
import com.expensa.backend.mensagem.MensagemEntity;
import com.expensa.backend.transacao.enums.FormaPagamentoEnum;
import com.expensa.backend.transacao.enums.OrigemEnum;
import com.expensa.backend.transacao.enums.TipoTransacaoEnum;
import java.math.BigDecimal;
import java.time.OffsetDateTime;

/**
 * Um lançamento, como o {@code transacaoSchema} do front. Campos sem valor saem
 * como {@code null} (a chave sempre existe). {@code dataHora} sai no fuso de
 * Brasília, com o offset ({@code 2025-03-13T08:12:00-03:00}).
 */
public record TransacaoDto(
        Long id,
        TipoTransacaoEnum tipo,
        BigDecimal valor,
        String descricao,
        CategoriaResumo categoria,
        FormaPagamentoEnum formaPagamento,
        String conta,
        OffsetDateTime dataHora,
        OrigemEnum origem,
        Integer duracaoAudioSegundos) {

    /** Só o que a lista precisa da categoria. */
    public record CategoriaResumo(Long id, String nome) {
    }

    /** Chame dentro de uma transação, com categoria e mensagem já carregadas. */
    public static TransacaoDto de(TransacaoEntity transacao) {
        MensagemEntity mensagem = transacao.getMensagem();
        return new TransacaoDto(
                transacao.getId(),
                transacao.getTipo(),
                transacao.getValor(),
                transacao.getDescricao(),
                new CategoriaResumo(transacao.getCategoria().getId(), transacao.getCategoria().getNome()),
                transacao.getFormaPagamento(),
                transacao.getConta(),
                transacao.getDataHora().atZone(FusoHorario.BRASIL).toOffsetDateTime(),
                transacao.getOrigem(),
                mensagem == null ? null : mensagem.getDuracaoAudioSegundos());
    }
}
