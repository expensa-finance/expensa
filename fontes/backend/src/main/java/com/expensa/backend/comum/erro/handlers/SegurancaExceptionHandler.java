package com.expensa.backend.comum.erro.handlers;

import org.springframework.core.annotation.Order;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/**
 * Devolve as exceções do Spring Security para o filtro dele, que responde 401 ou
 * 403. Sem isto, o {@link GenericoExceptionHandler} transformaria um
 * {@code @PreAuthorize} negado em 500.
 */
@Order(OrdemDosHandlers.SEGURANCA)
@RestControllerAdvice
class SegurancaExceptionHandler {

    @ExceptionHandler({AccessDeniedException.class, AuthenticationException.class})
    void devolverParaOSpringSecurity(RuntimeException ex) {
        throw ex;
    }
}
