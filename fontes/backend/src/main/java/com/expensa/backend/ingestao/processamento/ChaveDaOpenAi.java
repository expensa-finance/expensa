package com.expensa.backend.ingestao.processamento;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

/**
 * O Spring AI trata chave vazia como "sem autenticação" e sobe mesmo assim.
 * Com o perfil {@code ia}, chave ausente ou em branco tem que impedir a subida.
 */
@Component
@Profile("ia")
class ChaveDaOpenAi {

    ChaveDaOpenAi(@Value("${spring.ai.openai.api-key:}") String chave) {
        if (chave.isBlank()) {
            throw new IllegalStateException("OPENAI_API_KEY ausente ou em branco");
        }
    }
}
