package com.expensa.backend.ingestao.mensagens;

import com.expensa.backend.ingestao.rascunhos.RascunhoDto;
import com.expensa.backend.mensagem.MensagemEntity;
import com.expensa.backend.mensagem.enums.StatusMensagemEnum;
import com.expensa.backend.mensagem.enums.TipoMensagemEnum;

/**
 * Uma mensagem e o estado do processamento, como o {@code mensagemSchema} do front.
 * {@code rascunho} só vem em {@code RASCUNHO}; {@code erro}, só em {@code ERRO}.
 */
public record MensagemDto(Long id, TipoMensagemEnum tipo, StatusMensagemEnum status, RascunhoDto rascunho, String erro) {

    static MensagemDto de(MensagemEntity mensagem, RascunhoDto rascunho) {
        return new MensagemDto(mensagem.getId(), mensagem.getTipo(), mensagem.getStatus(), rascunho, mensagem.getErro());
    }
}
