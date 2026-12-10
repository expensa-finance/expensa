package com.expensa.backend.mensagem.enums;

import java.util.Arrays;
import java.util.Optional;

/**
 * Formatos de áudio aceitos em {@code POST /api/mensagens}, detectados pelo
 * conteúdo (magic bytes), nunca pelo nome nem pelo {@code Content-Type} enviado.
 * webm vem do Chrome, Firefox, Edge e Android; mp4, do Safari no iPhone.
 */
public enum FormatoDeAudioEnum {
    WEBM("audio/webm"),
    MP4("audio/mp4"),
    OGG("audio/ogg");

    private final String mimeType;

    FormatoDeAudioEnum(String mimeType) {
        this.mimeType = mimeType;
    }

    public String mimeType() {
        return mimeType;
    }

    public static Optional<FormatoDeAudioEnum> detectar(byte[] inicio) {
        return Arrays.stream(values()).filter(formato -> formato.reconhece(inicio)).findFirst();
    }

    private boolean reconhece(byte[] b) {
        return switch (this) {
            // Cabeçalho EBML (Matroska/WebM).
            case WEBM -> comeca(b, 0, 0x1A, 0x45, 0xDF, 0xA3);
            // Caixa "ftyp" a partir do byte 4 (ISO base media: mp4, m4a).
            case MP4 -> comeca(b, 4, 'f', 't', 'y', 'p');
            case OGG -> comeca(b, 0, 'O', 'g', 'g', 'S');
        };
    }

    private static boolean comeca(byte[] b, int posicao, int... esperado) {
        if (b.length < posicao + esperado.length) {
            return false;
        }
        for (int i = 0; i < esperado.length; i++) {
            if ((b[posicao + i] & 0xFF) != esperado[i]) {
                return false;
            }
        }
        return true;
    }
}
