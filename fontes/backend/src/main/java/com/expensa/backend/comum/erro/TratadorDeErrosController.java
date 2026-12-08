package com.expensa.backend.comum.erro;

import jakarta.validation.ConstraintViolationException;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.beans.TypeMismatchException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Transforma toda exceção que sai de um controller num {@link ProblemDetail}
 * ({@code application/problem+json}) com {@code detail} em pt-BR e, nos erros de
 * validação, {@code erros: { campo: mensagem }}. É o formato que o front lê em
 * {@code mensagemDeErro} e {@code errosDeCampo} ({@code src/utils/api.ts}).
 *
 * <p>Nada de mensagem de exceção, nome de classe ou stack trace na resposta: o
 * detalhe técnico vai só para o log.
 */
@Slf4j
@RestControllerAdvice
public class TratadorDeErrosController extends ResponseEntityExceptionHandler {

    static final String CAMPOS_INVALIDOS = "Confira os campos destacados.";
    static final String ERRO_INESPERADO = "Erro inesperado. Tente de novo em instantes.";

    // ── Exceções da aplicação ─────────────────────────────────────────────

    @ExceptionHandler(RecursoNaoEncontradoException.class)
    ProblemDetail naoEncontrado(RecursoNaoEncontradoException ex) {
        return problema(HttpStatus.NOT_FOUND, ex.getMessage(), Map.of());
    }

    @ExceptionHandler(ConflitoException.class)
    ProblemDetail conflito(ConflitoException ex) {
        return problema(HttpStatus.CONFLICT, ex.getMessage(), Map.of());
    }

    @ExceptionHandler(RegraDeNegocioException.class)
    ProblemDetail regraDeNegocio(RegraDeNegocioException ex) {
        return problema(HttpStatus.UNPROCESSABLE_CONTENT, ex.getMessage(), ex.getErros());
    }

    // ── Exceções das entities e do banco ──────────────────────────────────
    // Os services validam antes; chegar aqui indica um caso não previsto. As
    // mensagens dessas exceções são para o desenvolvedor, então vão só para o log.

    @ExceptionHandler(IllegalArgumentException.class)
    ProblemDetail argumentoInvalido(IllegalArgumentException ex) {
        log.warn("Argumento inválido não tratado pelo service", ex);
        return problema(HttpStatus.BAD_REQUEST, "Dados inválidos.", Map.of());
    }

    @ExceptionHandler(IllegalStateException.class)
    ProblemDetail estadoInvalido(IllegalStateException ex) {
        log.warn("Estado inválido não tratado pelo service", ex);
        return problema(HttpStatus.CONFLICT, "Esta operação não é permitida agora.", Map.of());
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    ProblemDetail violacaoDeIntegridade(DataIntegrityViolationException ex) {
        log.warn("Violação de integridade não tratada pelo service", ex);
        return problema(HttpStatus.CONFLICT, "Os dados conflitam com um registro existente.", Map.of());
    }

    /** {@code @Validated} em service ou controller, fora do binding do Spring MVC. */
    @ExceptionHandler(ConstraintViolationException.class)
    ProblemDetail violacaoDeRestricao(ConstraintViolationException ex) {
        Map<String, String> erros = new LinkedHashMap<>();
        ex.getConstraintViolations().forEach(v -> {
            String caminho = v.getPropertyPath().toString();
            String campo = caminho.substring(caminho.lastIndexOf('.') + 1);
            erros.putIfAbsent(campo, v.getMessage());
        });
        return problema(HttpStatus.BAD_REQUEST, CAMPOS_INVALIDOS, erros);
    }

    // ── Spring Security ───────────────────────────────────────────────────
    // Devolvidas ao filtro do Spring Security, que responde 401 ou 403. Sem isto,
    // o tratador genérico abaixo transformaria um @PreAuthorize negado em 500.

    @ExceptionHandler({AccessDeniedException.class, AuthenticationException.class})
    void devolverParaOSpringSecurity(RuntimeException ex) {
        throw ex;
    }

    // ── Qualquer outra ────────────────────────────────────────────────────

    @ExceptionHandler(Exception.class)
    ProblemDetail inesperado(Exception ex) {
        log.error("Erro inesperado", ex);
        return problema(HttpStatus.INTERNAL_SERVER_ERROR, ERRO_INESPERADO, Map.of());
    }

    // ── Exceções do Spring MVC (ResponseEntityExceptionHandler) ───────────

    /** {@code @Valid @RequestBody}: um erro por campo, o primeiro de cada. */
    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(
            MethodArgumentNotValidException ex, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        Map<String, String> erros = new LinkedHashMap<>();
        for (FieldError erro : ex.getBindingResult().getFieldErrors()) {
            erros.putIfAbsent(erro.getField(), mensagemOuPadrao(erro.getDefaultMessage()));
        }
        ex.getBindingResult().getGlobalErrors()
                .forEach(erro -> erros.putIfAbsent(erro.getObjectName(), mensagemOuPadrao(erro.getDefaultMessage())));
        return resposta(status, headers, CAMPOS_INVALIDOS, erros);
    }

    /** Validação de {@code @RequestParam} e {@code @PathVariable} ({@code @Positive}, {@code @Size}...). */
    @Override
    protected ResponseEntity<Object> handleHandlerMethodValidationException(
            HandlerMethodValidationException ex, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        Map<String, String> erros = new LinkedHashMap<>();
        ex.getParameterValidationResults().forEach(resultado -> {
            String nome = resultado.getMethodParameter().getParameterName();
            resultado.getResolvableErrors().stream().findFirst()
                    .ifPresent(erro -> erros.putIfAbsent(nome != null ? nome : "parametro",
                            mensagemOuPadrao(erro.getDefaultMessage())));
        });
        return resposta(status, headers, CAMPOS_INVALIDOS, erros);
    }

    /** {@code ?mes=abc}, {@code /transacoes/abc}: o valor não converte para o tipo do parâmetro. */
    @Override
    protected ResponseEntity<Object> handleTypeMismatch(
            TypeMismatchException ex, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        String nome = ex.getPropertyName() != null ? ex.getPropertyName() : "parametro";
        return resposta(status, headers, CAMPOS_INVALIDOS, Map.of(nome, "Valor inválido."));
    }

    @Override
    protected ResponseEntity<Object> handleMissingServletRequestParameter(
            MissingServletRequestParameterException ex, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        return resposta(status, headers, CAMPOS_INVALIDOS, Map.of(ex.getParameterName(), "Obrigatório."));
    }

    /** JSON malformado, tipo errado num campo ou valor fora do enum. */
    @Override
    protected ResponseEntity<Object> handleHttpMessageNotReadable(
            HttpMessageNotReadableException ex, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        return resposta(status, headers, "Corpo da requisição inválido.", Map.of());
    }

    /**
     * Ponto por onde passam as demais exceções do Spring MVC (404 de rota, 405, 413,
     * 415...). O {@code detail} padrão delas vem em inglês e às vezes cita detalhes
     * internos, então é trocado por uma mensagem em pt-BR pelo status.
     */
    @Override
    protected ResponseEntity<Object> handleExceptionInternal(
            Exception ex, @Nullable Object body, HttpHeaders headers, HttpStatusCode statusCode, WebRequest request) {
        ProblemDetail problema = body instanceof ProblemDetail pd ? pd : ProblemDetail.forStatus(statusCode);
        boolean temMotivoProprio = ex instanceof ResponseStatusException rse && rse.getReason() != null;
        if (!temMotivoProprio) {
            problema.setDetail(mensagemPadrao(statusCode));
        }
        if (statusCode.is5xxServerError()) {
            log.error("Erro do Spring MVC", ex);
        }
        return super.handleExceptionInternal(ex, problema, headers, statusCode, request);
    }

    // ── Apoio ─────────────────────────────────────────────────────────────

    private ResponseEntity<Object> resposta(
            HttpStatusCode status, HttpHeaders headers, String detalhe, Map<String, String> erros) {
        return ResponseEntity.status(status).headers(headers).body(problema(status, detalhe, erros));
    }

    static ProblemDetail problema(HttpStatusCode status, String detalhe, Map<String, String> erros) {
        ProblemDetail problema = ProblemDetail.forStatusAndDetail(status, detalhe);
        if (!erros.isEmpty()) {
            problema.setProperty("erros", erros);
        }
        return problema;
    }

    private static String mensagemOuPadrao(@Nullable String mensagem) {
        return mensagem != null && !mensagem.isBlank() ? mensagem : "Valor inválido.";
    }

    static String mensagemPadrao(HttpStatusCode status) {
        return switch (status.value()) {
            case 400 -> "Requisição inválida.";
            case 401 -> "Faça login para continuar.";
            case 403 -> "Acesso negado.";
            case 404 -> "Não encontrado.";
            case 405 -> "Método não permitido.";
            case 406 -> "Formato de resposta não suportado.";
            case 409 -> "Os dados conflitam com um registro existente.";
            case 413 -> "Arquivo grande demais.";
            case 415 -> "Formato não suportado.";
            case 429 -> "Muitas requisições. Tente de novo em instantes.";
            default -> status.is5xxServerError() ? ERRO_INESPERADO : "Não foi possível concluir a operação.";
        };
    }
}
