package com.expensa.backend.transacao;

import com.expensa.backend.mensagem.TipoMensagem;

/** Como o lançamento entrou: digitado (MANUAL) ou a partir de uma mensagem. */
public enum Origem {
    MANUAL,
    TEXTO,
    AUDIO,
    FOTO,
    PDF;

    public static Origem de(TipoMensagem tipo) {
        return switch (tipo) {
            case TEXTO -> TEXTO;
            case AUDIO -> AUDIO;
            case FOTO -> FOTO;
            case PDF -> PDF;
        };
    }
}
