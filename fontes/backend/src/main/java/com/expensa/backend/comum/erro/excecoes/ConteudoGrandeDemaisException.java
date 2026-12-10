package com.expensa.backend.comum.erro.excecoes;

/** Arquivo ou áudio acima do limite (413). Mensagem em pt-BR. */
public class ConteudoGrandeDemaisException extends RuntimeException {

    public ConteudoGrandeDemaisException(String detalhe) {
        super(detalhe);
    }
}
