package com.expensa.backend.comum.texto;

import java.text.Normalizer;
import java.util.Locale;

/**
 * Normaliza texto para busca: sem acento, minúsculas e sem espaço nas pontas
 * ("  Café " vira "cafe"). Mesma regra do {@code normalizar} do front
 * ({@code utils/resumo-despesas.ts}).
 */
public final class TextoDeBusca {

    private static final Locale PT_BR = Locale.forLanguageTag("pt-BR");

    private TextoDeBusca() {
    }

    public static String normalizar(String texto) {
        if (texto == null) {
            return "";
        }
        String semAcento = Normalizer.normalize(texto, Normalizer.Form.NFD).replaceAll("\\p{M}", "");
        return semAcento.toLowerCase(PT_BR).strip();
    }

    /** Escapa {@code %}, {@code _} e {@code \} para usar o termo num {@code like ... escape '\'}. */
    public static String escaparLike(String termo) {
        return termo.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }
}
