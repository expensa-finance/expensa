package com.expensa.backend.comum.erro.handlers;

import lombok.extern.slf4j.Slf4j;
import org.springframework.core.annotation.Order;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import static com.expensa.backend.comum.erro.Problemas.problema;

/**
 * Restrições do banco (unique, FK, CHECK) que o service não converteu numa
 * exceção da aplicação. O nome da constraint fica só no log.
 */
@Slf4j
@Order(OrdemDosHandlers.BANCO)
@RestControllerAdvice
class BancoExceptionHandler {

    @ExceptionHandler(DataIntegrityViolationException.class)
    ProblemDetail violacaoDeIntegridade(DataIntegrityViolationException ex) {
        log.warn("Violação de integridade não tratada pelo service", ex);
        return problema(HttpStatus.CONFLICT, "Os dados conflitam com um registro existente.");
    }
}
