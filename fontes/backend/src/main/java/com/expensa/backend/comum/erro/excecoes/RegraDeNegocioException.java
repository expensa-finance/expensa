package com.expensa.backend.comum.erro.excecoes;

import java.util.Map;

/**
 * Dados bem formados que a regra de negócio recusa (422): categoria que o usuário
 * não pode usar, valor fora do permitido. A mensagem e os erros por campo vão para
 * o usuário, então precisam estar em pt-BR.
 */
public class RegraDeNegocioException extends RuntimeException {

    private final Map<String, String> erros;

    public RegraDeNegocioException(String detalhe) {
        this(detalhe, Map.of());
    }

    public RegraDeNegocioException(String detalhe, Map<String, String> erros) {
        super(detalhe);
        this.erros = Map.copyOf(erros);
    }

    public Map<String, String> getErros() {
        return erros;
    }
}
