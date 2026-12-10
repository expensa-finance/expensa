package com.expensa.backend.comum.tempo;

import java.time.ZoneId;

/**
 * Fuso dos usuários. Datas ficam em UTC no banco ({@code timestamptz}); o fuso só
 * entra para decidir em que dia ou mês um lançamento cai e para formatar a resposta.
 */
public final class FusoHorario {

    public static final ZoneId BRASIL = ZoneId.of("America/Sao_Paulo");

    private FusoHorario() {
    }
}
