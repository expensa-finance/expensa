package com.expensa.backend.ingestao.processamento;

/**
 * O que pode ir para o log de uma falha da leitura: classe, status e o
 * {@code code}/{@code type} da OpenAI. Nunca a mensagem da exceção.
 */
interface DetalheDaFalha {

    Integer statusHttp();

    String codigo();

    String tipo();

    String classe();
}
