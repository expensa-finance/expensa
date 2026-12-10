package com.expensa.backend.suporte;

import java.util.Arrays;
import org.springframework.mock.web.MockMultipartFile;

/** Arquivos de teste para {@code POST /api/mensagens}: só o cabeçalho de cada formato importa. */
public final class Audios {

    private Audios() {
    }

    public static MockMultipartFile webm() {
        return arquivo("audio/webm", 0x1A, 0x45, 0xDF, 0xA3);
    }

    public static MockMultipartFile mp4() {
        return arquivo("audio/mp4", 0x00, 0x00, 0x00, 0x20, 'f', 't', 'y', 'p', 'M', '4', 'A', ' ');
    }

    public static MockMultipartFile ogg() {
        return arquivo("audio/ogg", 'O', 'g', 'g', 'S');
    }

    /** Um PNG que diz ser webm: o servidor precisa recusar pelo conteúdo. */
    public static MockMultipartFile pngDisfarcado() {
        return arquivo("audio/webm", 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A);
    }

    private static MockMultipartFile arquivo(String tipoDeclarado, int... cabecalho) {
        byte[] conteudo = Arrays.copyOf(new byte[0], 2048);
        for (int i = 0; i < cabecalho.length; i++) {
            conteudo[i] = (byte) cabecalho[i];
        }
        return new MockMultipartFile("audio", "gravacao", tipoDeclarado, conteudo);
    }
}
