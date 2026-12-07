package com.expensa.backend.transacao;

import com.expensa.backend.mensagem.TipoMensagemEnum;

/** Como o lançamento entrou: digitado (MANUAL) ou a partir de uma mensagem. */
public enum OrigemEnum {
    MANUAL,
    TEXTO,
    AUDIO,
    FOTO,
    PDF;

    public static OrigemEnum de(TipoMensagemEnum tipo) {
        return switch (tipo) {
            case TEXTO -> TEXTO;
            case AUDIO -> AUDIO;
            case FOTO -> FOTO;
            case PDF -> PDF;
        };
    }
}
