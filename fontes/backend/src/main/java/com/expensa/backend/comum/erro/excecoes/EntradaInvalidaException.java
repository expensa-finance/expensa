package com.expensa.backend.comum.erro.excecoes;

import java.util.Map;

/**
 * Entrada que passou pelo Bean Validation, mas que o service recusa ao conferir com
 * o banco (400): categoria inexistente ou de outro usuário, item repetido. Mesmo
 * formato da validação comum, com {@code erros} por campo em pt-BR.
 */
public class EntradaInvalidaException extends RuntimeException {

    private final Map<String, String> erros;

    public EntradaInvalidaException(Map<String, String> erros) {
        super("Confira os campos destacados.");
        this.erros = Map.copyOf(erros);
    }

    public Map<String, String> getErros() {
        return erros;
    }
}
