package com.expensa.backend.comum.erro.excecoes;

import java.util.Map;

/**
 * O pedido conflita com o estado atual (409): e-mail já cadastrado, rascunho já
 * confirmado. A mensagem e os erros por campo vão para o usuário, então precisam
 * estar em pt-BR.
 */
public class ConflitoException extends RuntimeException {

    private final Map<String, String> erros;

    public ConflitoException(String detalhe) {
        this(detalhe, Map.of());
    }

    public ConflitoException(String detalhe, Map<String, String> erros) {
        super(detalhe);
        this.erros = Map.copyOf(erros);
    }

    public Map<String, String> getErros() {
        return erros;
    }
}
