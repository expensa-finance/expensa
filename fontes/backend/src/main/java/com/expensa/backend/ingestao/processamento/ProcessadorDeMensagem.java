package com.expensa.backend.ingestao.processamento;

/**
 * Lê uma mensagem (transcreve o áudio e extrai o gasto). Hoje só existe o
 * {@link ProcessadorFalso}; o com IA (Spring AI) entra na Fase 5 do PLAN.md.
 * Qualquer exceção vira {@code ERRO} na mensagem, com texto genérico para o usuário.
 */
public interface ProcessadorDeMensagem {

    LeituraDaMensagem ler(EntradaDaLeitura entrada);
}
