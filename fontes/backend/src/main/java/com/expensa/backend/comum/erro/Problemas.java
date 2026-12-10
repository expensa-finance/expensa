package com.expensa.backend.comum.erro;

import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;

import java.util.Map;

/**
 * Monta os {@link ProblemDetail} que a API devolve: {@code detail} em pt-BR e, nos
 * erros de validação, {@code erros: { campo: mensagem }}. É o formato que o front
 * lê em {@code mensagemDeErro} e {@code errosDeCampo} ({@code src/utils/api.ts}).
 */
public final class Problemas {

    public static final String CAMPOS_INVALIDOS = "Confira os campos destacados.";
    public static final String VALOR_INVALIDO = "Valor inválido.";
    public static final String ERRO_INESPERADO = "Erro inesperado. Tente de novo em instantes.";

    private Problemas() {
    }

    public static ProblemDetail problema(HttpStatusCode status, String detalhe) {
        return problema(status, detalhe, Map.of());
    }

    public static ProblemDetail problema(HttpStatusCode status, String detalhe, Map<String, String> erros) {
        ProblemDetail problema = ProblemDetail.forStatusAndDetail(status, detalhe);
        if (!erros.isEmpty()) {
            problema.setProperty("erros", erros);
        }
        return problema;
    }

    /** Erro de validação (400) com um erro por campo. */
    public static ResponseEntity<ProblemDetail> camposInvalidos(HttpStatusCode status, Map<String, String> erros) {
        return ResponseEntity.status(status).body(problema(status, CAMPOS_INVALIDOS, erros));
    }

    /**
     * Caminho de um campo no formato do Zod, que o front usa para achar o campo do
     * formulário: {@code categorias[0].limite} vira {@code categorias.0.limite}.
     */
    public static String caminhoDoCampo(String caminho) {
        return caminho.replaceAll("\\[(\\d+)]", ".$1");
    }

    /** Mensagem genérica em pt-BR para quando a exceção não traz uma própria. */
    public static String mensagemPadrao(HttpStatusCode status) {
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
