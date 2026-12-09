package com.expensa.backend.comum.erro.handlers;

import lombok.extern.slf4j.Slf4j;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import static com.expensa.backend.comum.erro.Problemas.ERRO_INESPERADO;
import static com.expensa.backend.comum.erro.Problemas.problema;

/**
 * Última rede: qualquer exceção que nenhum outro handler tratou vira 500 com uma
 * mensagem genérica. O detalhe (mensagem e stack trace) vai só para o log.
 */
@Slf4j
@Order(OrdemDosHandlers.GENERICO)
@RestControllerAdvice
class GenericoExceptionHandler {

    @ExceptionHandler(Exception.class)
    ProblemDetail inesperado(Exception ex) {
        log.error("Erro inesperado", ex);
        return problema(HttpStatus.INTERNAL_SERVER_ERROR, ERRO_INESPERADO);
    }
}
