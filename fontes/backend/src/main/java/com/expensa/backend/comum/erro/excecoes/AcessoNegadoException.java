package com.expensa.backend.comum.erro.excecoes;

/** Usuário identificado, mas sem permissão para a ação (403). Mensagem em pt-BR. */
public class AcessoNegadoException extends RuntimeException {

    public AcessoNegadoException() {
        super("Acesso negado.");
    }

    public AcessoNegadoException(String detalhe) {
        super(detalhe);
    }
}
