package com.expensa.backend.comum.erro.handlers;

import lombok.extern.slf4j.Slf4j;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import static com.expensa.backend.comum.erro.Problemas.problema;

/**
 * Regras que as entities garantem por conta própria (categoria de outro usuário,
 * transição de status inválida). Os services validam antes, então chegar aqui
 * indica um caso não previsto. A mensagem dessas exceções é para o desenvolvedor:
 * vai só para o log, e o usuário recebe uma genérica.
 */
@Slf4j
@Order(OrdemDosHandlers.ENTIDADE)
@RestControllerAdvice
class EntidadeExceptionHandler {

    @ExceptionHandler(IllegalArgumentException.class)
    ProblemDetail argumentoInvalido(IllegalArgumentException ex) {
        log.warn("Argumento inválido não tratado pelo service", ex);
        return problema(HttpStatus.BAD_REQUEST, "Dados inválidos.");
    }

    @ExceptionHandler(IllegalStateException.class)
    ProblemDetail estadoInvalido(IllegalStateException ex) {
        log.warn("Estado inválido não tratado pelo service", ex);
        return problema(HttpStatus.CONFLICT, "Esta operação não é permitida agora.");
    }
}
