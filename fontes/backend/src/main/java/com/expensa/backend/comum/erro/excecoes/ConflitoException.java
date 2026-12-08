package com.expensa.backend.comum.erro.excecoes;

/**
 * O pedido conflita com o estado atual (409): e-mail já cadastrado, rascunho já
 * confirmado. A mensagem vai para o usuário, então precisa estar em pt-BR.
 */
public class ConflitoException extends RuntimeException {

    public ConflitoException(String detalhe) {
        super(detalhe);
    }
}
