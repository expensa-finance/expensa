package com.expensa.backend.comum.erro.excecoes;

/**
 * Recurso que não existe ou que é de outro usuário. Os dois casos respondem 404
 * com a mesma mensagem, para não revelar que o id existe (IDOR).
 */
public class RecursoNaoEncontradoException extends RuntimeException {

    public RecursoNaoEncontradoException() {
        super("Não encontrado.");
    }

    public RecursoNaoEncontradoException(String detalhe) {
        super(detalhe);
    }
}
