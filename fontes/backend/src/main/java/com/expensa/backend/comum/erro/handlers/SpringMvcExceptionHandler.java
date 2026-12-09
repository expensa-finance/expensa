package com.expensa.backend.comum.erro.handlers;

import com.expensa.backend.comum.erro.Problemas;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

/**
 * As demais exceções do Spring MVC: rota inexistente (404), método não permitido
 * (405), arquivo grande demais (413), formato não suportado (415)... O
 * {@code detail} padrão delas vem em inglês e às vezes cita detalhes internos,
 * então é trocado por uma mensagem em pt-BR pelo status.
 *
 * <p>As exceções de validação também passam por aqui no Spring, mas o
 * {@link ValidacaoExceptionHandler} vem antes e as trata primeiro.
 */
@Slf4j
@Order(OrdemDosHandlers.SPRING_MVC)
@RestControllerAdvice
class SpringMvcExceptionHandler extends ResponseEntityExceptionHandler {

    @Override
    protected ResponseEntity<Object> handleExceptionInternal(
            Exception ex, @Nullable Object body, HttpHeaders headers, HttpStatusCode statusCode, WebRequest request) {
        ProblemDetail problema = body instanceof ProblemDetail pd ? pd : ProblemDetail.forStatus(statusCode);
        boolean temMotivoProprio = ex instanceof ResponseStatusException rse && rse.getReason() != null;
        if (!temMotivoProprio) {
            problema.setDetail(Problemas.mensagemPadrao(statusCode));
        }
        if (statusCode.is5xxServerError()) {
            log.error("Erro do Spring MVC", ex);
        }
        return super.handleExceptionInternal(ex, problema, headers, statusCode, request);
    }
}
