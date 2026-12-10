package com.expensa.backend.ingestao.processamento;

import com.openai.errors.OpenAIIoException;
import com.openai.errors.OpenAIServiceException;
import java.net.http.HttpTimeoutException;
import java.util.concurrent.TimeoutException;

/**
 * Separa o que a OpenAI devolveu: temporário (a fila tenta de novo),
 * configuração (erro definitivo, log em ERROR) ou conteúdo (erro de leitura).
 * A mensagem da exceção do provedor não é guardada.
 */
final class FalhaDaOpenAi {

    private FalhaDaOpenAi() {
    }

    /** {@code null} quando a exceção não é da OpenAI nem um timeout. */
    static RuntimeException classificar(Throwable erro, boolean transcricao) {
        Throwable atual = erro;
        for (int i = 0; atual != null && i < 8; i++) {
            if (atual instanceof OpenAIServiceException servico) {
                return classificar(servico, transcricao);
            }
            if (atual instanceof OpenAIIoException || ehTimeout(atual)) {
                return new FalhaTemporaria(atual.getClass(), null, null, null);
            }
            Throwable causa = atual.getCause();
            atual = causa == atual ? null : causa;
        }
        return null;
    }

    private static RuntimeException classificar(OpenAIServiceException servico, boolean transcricao) {
        int status = servico.statusCode();
        String codigo = servico.code().orElse(null);
        String tipo = servico.type().orElse(null);
        if (status == 429 && "insufficient_quota".equals(tipo)) {
            return new FalhaDeConfiguracao(status, codigo, tipo, servico.getClass());
        }
        if (status == 408 || status == 409 || status == 429 || status >= 500) {
            return new FalhaTemporaria(servico.getClass(), status, codigo, tipo);
        }
        if (status == 400 && transcricao) {
            return new FalhaDeLeitura(ProcessarMensagemJob.ERRO_DE_LEITURA, status, codigo, tipo, servico.getClass());
        }
        return new FalhaDeConfiguracao(status, codigo, tipo, servico.getClass());
    }

    private static boolean ehTimeout(Throwable erro) {
        return erro instanceof TimeoutException
                || erro instanceof HttpTimeoutException
                || erro instanceof java.net.SocketTimeoutException;
    }
}
