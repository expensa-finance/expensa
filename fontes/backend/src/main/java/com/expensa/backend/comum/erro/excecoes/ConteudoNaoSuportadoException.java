package com.expensa.backend.comum.erro.excecoes;

/** Arquivo de um tipo que a API não aceita (415). Mensagem em pt-BR. */
public class ConteudoNaoSuportadoException extends RuntimeException {

    public ConteudoNaoSuportadoException(String detalhe) {
        super(detalhe);
    }
}
