package com.expensa.backend.ingestao.processamento;

import com.expensa.backend.mensagem.enums.TipoMensagemEnum;
import java.time.Instant;
import java.util.List;

/**
 * O que o processador recebe. Só o necessário: nada de e-mail, nome ou dados de
 * outras contas (skill {@code seguranca-upload-ia}).
 *
 * @param texto conteúdo da mensagem de texto; nulo nas de áudio
 * @param audio conteúdo do áudio; nulo nas de texto
 * @param categorias as que o usuário pode usar (padrão e dele), para a IA escolher
 * @param agora para resolver "hoje", "ontem"
 */
public record EntradaDaLeitura(
        TipoMensagemEnum tipo,
        String texto,
        byte[] audio,
        String mimeType,
        List<CategoriaDisponivel> categorias,
        Instant agora) {

    public record CategoriaDisponivel(Long id, String nome) {
    }
}
