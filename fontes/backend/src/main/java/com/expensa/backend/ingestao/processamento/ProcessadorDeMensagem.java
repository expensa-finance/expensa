package com.expensa.backend.ingestao.processamento;

/**
 * Lê uma mensagem (transcreve o áudio e extrai o gasto). Fora do perfil {@code ia}
 * quem responde é o {@link ProcessadorFalso}; com o perfil, o {@link ProcessadorComIa}.
 * Falha temporária da OpenAI sobe para a fila tentar de novo; as outras viram {@code ERRO}.
 */
public interface ProcessadorDeMensagem {

    LeituraDaMensagem ler(EntradaDaLeitura entrada);
}
