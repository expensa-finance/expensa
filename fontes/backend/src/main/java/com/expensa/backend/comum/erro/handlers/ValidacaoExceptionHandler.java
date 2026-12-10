package com.expensa.backend.comum.erro.handlers;

import jakarta.validation.ConstraintViolationException;
import org.jspecify.annotations.Nullable;
import org.springframework.beans.TypeMismatchException;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.validation.method.ParameterErrors;
import org.springframework.web.method.annotation.HandlerMethodValidationException;

import java.util.LinkedHashMap;
import java.util.Map;

import static com.expensa.backend.comum.erro.Problemas.VALOR_INVALIDO;
import static com.expensa.backend.comum.erro.Problemas.caminhoDoCampo;
import static com.expensa.backend.comum.erro.Problemas.camposInvalidos;
import static com.expensa.backend.comum.erro.Problemas.problema;

/**
 * Entrada inválida (400): corpo, parâmetros e path variables. Cada campo com
 * problema aparece em {@code erros}, com a primeira mensagem dele.
 */
@Order(OrdemDosHandlers.VALIDACAO)
@RestControllerAdvice
class ValidacaoExceptionHandler {

    private static final HttpStatus STATUS = HttpStatus.BAD_REQUEST;

    /** {@code @Valid @RequestBody}. Itens de lista saem como {@code categorias.0.limite}, como no Zod. */
    @ExceptionHandler(MethodArgumentNotValidException.class)
    ResponseEntity<ProblemDetail> corpoInvalido(MethodArgumentNotValidException ex) {
        Map<String, String> erros = new LinkedHashMap<>();
        for (FieldError erro : ex.getBindingResult().getFieldErrors()) {
            erros.putIfAbsent(caminhoDoCampo(erro.getField()), mensagemOuPadrao(erro.getDefaultMessage()));
        }
        ex.getBindingResult().getGlobalErrors()
                .forEach(erro -> erros.putIfAbsent(erro.getObjectName(), mensagemOuPadrao(erro.getDefaultMessage())));
        return camposInvalidos(STATUS, erros);
    }

    /** {@code @RequestParam} e {@code @PathVariable} com restrição ({@code @Positive}, {@code @Size}...). */
    @ExceptionHandler(HandlerMethodValidationException.class)
    ResponseEntity<ProblemDetail> parametroInvalido(HandlerMethodValidationException ex) {
        Map<String, String> erros = new LinkedHashMap<>();
        ex.getParameterValidationResults().forEach(resultado -> {
            // Corpo com @Valid num método que também valida parâmetros: os erros são
            // dos campos do corpo, não do parâmetro inteiro.
            if (resultado instanceof ParameterErrors errosDoCorpo) {
                errosDoCorpo.getFieldErrors().forEach(erro -> erros.putIfAbsent(
                        caminhoDoCampo(erro.getField()), mensagemOuPadrao(erro.getDefaultMessage())));
                return;
            }
            String nome = resultado.getMethodParameter().getParameterName();
            resultado.getResolvableErrors().stream().findFirst().ifPresent(erro ->
                    erros.putIfAbsent(nome != null ? nome : "parametro", mensagemOuPadrao(erro.getDefaultMessage())));
        });
        return camposInvalidos(STATUS, erros);
    }

    /** {@code @Validated} fora do binding do Spring MVC (por exemplo, num service). */
    @ExceptionHandler(ConstraintViolationException.class)
    ResponseEntity<ProblemDetail> restricaoViolada(ConstraintViolationException ex) {
        Map<String, String> erros = new LinkedHashMap<>();
        ex.getConstraintViolations().forEach(violacao -> {
            String caminho = violacao.getPropertyPath().toString();
            erros.putIfAbsent(caminhoDoCampo(caminho.substring(caminho.lastIndexOf('.') + 1)), violacao.getMessage());
        });
        return camposInvalidos(STATUS, erros);
    }

    /** {@code ?mes=março}, {@code /transacoes/abc}: o valor não converte para o tipo do parâmetro. */
    @ExceptionHandler(TypeMismatchException.class)
    ResponseEntity<ProblemDetail> tipoErrado(TypeMismatchException ex) {
        String nome = ex.getPropertyName() != null ? ex.getPropertyName() : "parametro";
        return camposInvalidos(STATUS, Map.of(nome, VALOR_INVALIDO));
    }

    @ExceptionHandler(MissingServletRequestParameterException.class)
    ResponseEntity<ProblemDetail> parametroAusente(MissingServletRequestParameterException ex) {
        return camposInvalidos(STATUS, Map.of(ex.getParameterName(), "Obrigatório."));
    }

    /** JSON malformado, tipo errado num campo ou valor fora do enum. */
    @ExceptionHandler(HttpMessageNotReadableException.class)
    ProblemDetail corpoIlegivel(HttpMessageNotReadableException ex) {
        return problema(STATUS, "Corpo da requisição inválido.");
    }

    private static String mensagemOuPadrao(@Nullable String mensagem) {
        return mensagem != null && !mensagem.isBlank() ? mensagem : VALOR_INVALIDO;
    }
}
