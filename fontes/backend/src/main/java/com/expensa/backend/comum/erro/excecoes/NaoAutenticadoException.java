package com.expensa.backend.comum.erro.excecoes;

/**
 * Sem sessão, sessão expirada ou login recusado (401). A mensagem vai para o
 * usuário, então precisa estar em pt-BR e não pode revelar se o e-mail existe.
 */
public class NaoAutenticadoException extends RuntimeException {

    public NaoAutenticadoException() {
        super("Faça login para continuar.");
    }

    public NaoAutenticadoException(String detalhe) {
        super(detalhe);
    }
}
