package com.expensa.backend.comum.erro.handlers;

import org.springframework.core.Ordered;

/**
 * Ordem em que o Spring consulta os handlers. Ele usa o <b>primeiro</b> handler
 * (na ordem abaixo) que trata a exceção, então os específicos vêm antes e o
 * genérico ({@code Exception}) fica por último. A validação vem antes do
 * {@link SpringMvcExceptionHandler} porque os dois tratam as mesmas exceções.
 */
final class OrdemDosHandlers {

    static final int VALIDACAO = 10;
    static final int APLICACAO = 20;
    static final int SEGURANCA = 30;
    static final int ENTIDADE = 40;
    static final int BANCO = 50;
    static final int SPRING_MVC = Ordered.LOWEST_PRECEDENCE - 1;
    static final int GENERICO = Ordered.LOWEST_PRECEDENCE;

    private OrdemDosHandlers() {
    }
}
