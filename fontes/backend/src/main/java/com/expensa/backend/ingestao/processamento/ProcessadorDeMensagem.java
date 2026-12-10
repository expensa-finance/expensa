package com.expensa.backend.ingestao.processamento;

/**
 * Lê uma mensagem (transcreve o áudio e extrai o gasto). Fora do perfil {@code ia}
 * quem responde é o {@link ProcessadorFalso}; com o perfil, o {@link ProcessadorComIa}.
 * Qualquer exceção vira {@code ERRO} na mensagem, com texto genérico para o usuário.
 */
public interface ProcessadorDeMensagem {

    LeituraDaMensagem ler(EntradaDaLeitura entrada);
}
