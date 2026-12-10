package com.expensa.backend.comum.erro.handlers;

import com.expensa.backend.comum.erro.excecoes.AcessoNegadoException;
import com.expensa.backend.comum.erro.excecoes.ConflitoException;
import com.expensa.backend.comum.erro.excecoes.ConteudoGrandeDemaisException;
import com.expensa.backend.comum.erro.excecoes.ConteudoNaoSuportadoException;
import com.expensa.backend.comum.erro.excecoes.EntradaInvalidaException;
import com.expensa.backend.comum.erro.excecoes.MuitasRequisicoesException;
import com.expensa.backend.comum.erro.excecoes.NaoAutenticadoException;
import com.expensa.backend.comum.erro.excecoes.RecursoNaoEncontradoException;
import com.expensa.backend.comum.erro.excecoes.RegraDeNegocioException;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import static com.expensa.backend.comum.erro.Problemas.problema;

/**
 * Exceções lançadas pelos services de propósito. A mensagem delas já é escrita
 * para o usuário (pt-BR), então vai direto no {@code detail}.
 */
@Order(OrdemDosHandlers.APLICACAO)
@RestControllerAdvice
class AplicacaoExceptionHandler {

    @ExceptionHandler(RecursoNaoEncontradoException.class)
    ProblemDetail naoEncontrado(RecursoNaoEncontradoException ex) {
        return problema(HttpStatus.NOT_FOUND, ex.getMessage());
    }

    @ExceptionHandler(ConflitoException.class)
    ProblemDetail conflito(ConflitoException ex) {
        return problema(HttpStatus.CONFLICT, ex.getMessage(), ex.getErros());
    }

    @ExceptionHandler(EntradaInvalidaException.class)
    ProblemDetail entradaInvalida(EntradaInvalidaException ex) {
        return problema(HttpStatus.BAD_REQUEST, ex.getMessage(), ex.getErros());
    }

    @ExceptionHandler(NaoAutenticadoException.class)
    ProblemDetail naoAutenticado(NaoAutenticadoException ex) {
        return problema(HttpStatus.UNAUTHORIZED, ex.getMessage());
    }

    @ExceptionHandler(AcessoNegadoException.class)
    ProblemDetail acessoNegado(AcessoNegadoException ex) {
        return problema(HttpStatus.FORBIDDEN, ex.getMessage());
    }

    @ExceptionHandler(ConteudoGrandeDemaisException.class)
    ProblemDetail grandeDemais(ConteudoGrandeDemaisException ex) {
        return problema(HttpStatus.CONTENT_TOO_LARGE, ex.getMessage());
    }

    @ExceptionHandler(ConteudoNaoSuportadoException.class)
    ProblemDetail naoSuportado(ConteudoNaoSuportadoException ex) {
        return problema(HttpStatus.UNSUPPORTED_MEDIA_TYPE, ex.getMessage());
    }

    @ExceptionHandler(MuitasRequisicoesException.class)
    ProblemDetail muitasRequisicoes(MuitasRequisicoesException ex) {
        return problema(HttpStatus.TOO_MANY_REQUESTS, ex.getMessage());
    }

    @ExceptionHandler(RegraDeNegocioException.class)
    ProblemDetail regraDeNegocio(RegraDeNegocioException ex) {
        return problema(HttpStatus.UNPROCESSABLE_CONTENT, ex.getMessage(), ex.getErros());
    }
}
