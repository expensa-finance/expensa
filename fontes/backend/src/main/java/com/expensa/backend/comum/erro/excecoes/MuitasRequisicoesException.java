package com.expensa.backend.comum.erro.excecoes;

/** Passou do limite de requisições (429). Mensagem em pt-BR, que o front mostra. */
public class MuitasRequisicoesException extends RuntimeException {

    public MuitasRequisicoesException(String detalhe) {
        super(detalhe);
    }
}
