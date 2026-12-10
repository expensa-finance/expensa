package com.expensa.backend.comum.erro.handlers;

import com.expensa.backend.comum.erro.excecoes.ConflitoException;
import com.expensa.backend.comum.erro.excecoes.RecursoNaoEncontradoException;
import com.expensa.backend.comum.erro.excecoes.RegraDeNegocioException;

import jakarta.validation.Valid;
import org.apache.tomcat.util.http.fileupload.impl.FileSizeLimitExceededException;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.MediaType;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

import java.math.BigDecimal;
import java.time.YearMonth;
import java.util.Map;

import static com.expensa.backend.comum.erro.Problemas.CAMPOS_INVALIDOS;
import static com.expensa.backend.comum.erro.Problemas.ERRO_INESPERADO;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Testa os handlers juntos, como rodam de verdade: a ordem entre eles decide qual
 * trata cada exceção. Cada exceção que pode sair de um controller vira um ProblemDetail com
 * {@code detail} em pt-BR, sem vazar mensagem interna, e com {@code erros} por
 * campo nos casos de validação.
 */
@WithMockUser
@WebMvcTest(ExceptionHandlersTests.ErrosDeTesteController.class)
// Classes aninhadas em testes ficam fora do scan do Spring Boot (TestTypeExcludeFilter).
@Import(ExceptionHandlersTests.ErrosDeTesteController.class)
class ExceptionHandlersTests {

    @Autowired
    MockMvc mvc;

    @Test
    void recursoNaoEncontradoResponde404() throws Exception {
        problema(mvc.perform(get("/teste/nao-encontrado")), 404, "Não encontrado.");
    }

    @Test
    void conflitoResponde409ComAMensagemDaExcecao() throws Exception {
        problema(mvc.perform(get("/teste/conflito")), 409, "E-mail já cadastrado.");
    }

    @Test
    void regraDeNegocioResponde422ComErrosPorCampo() throws Exception {
        problema(mvc.perform(get("/teste/regra")), 422, "Categoria inválida.")
                .andExpect(jsonPath("$.erros.categoriaId").value("Categoria não encontrada."));
    }

    @Test
    void excecoesInternasNaoVazamAMensagem() throws Exception {
        problema(mvc.perform(get("/teste/argumento")), 400, "Dados inválidos.");
        problema(mvc.perform(get("/teste/estado")), 409, "Esta operação não é permitida agora.");
        problema(mvc.perform(get("/teste/integridade")), 409, "Os dados conflitam com um registro existente.");
        problema(mvc.perform(get("/teste/inesperado")), 500, ERRO_INESPERADO);
    }

    @Test
    void acessoNegadoContinuaComOSpringSecurity() throws Exception {
        mvc.perform(get("/teste/negado")).andExpect(status().isForbidden());
    }

    @Test
    void corpoInvalidoTrazUmErroPorCampoEmPortugues() throws Exception {
        var resposta = mvc.perform(post("/teste/corpo").with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        { "nome": " ", "valor": -1 }
                        """));
        problema(resposta, 400, CAMPOS_INVALIDOS)
                .andExpect(jsonPath("$.erros.nome").value("Informe o nome."))
                // Mensagem padrão do Bean Validation, em pt-BR pelo locale fixo.
                .andExpect(jsonPath("$.erros.valor").value(containsString("maior que 0")));
    }

    @Test
    void jsonMalformadoResponde400() throws Exception {
        var resposta = mvc.perform(post("/teste/corpo").with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{ nome: "));
        problema(resposta, 400, "Corpo da requisição inválido.");
    }

    @Test
    void parametroComTipoErradoOuAusenteApontaOCampo() throws Exception {
        problema(mvc.perform(get("/teste/mes").param("mes", "março")), 400, CAMPOS_INVALIDOS)
                .andExpect(jsonPath("$.erros.mes").value("Valor inválido."));
        problema(mvc.perform(get("/teste/mes")), 400, CAMPOS_INVALIDOS)
                .andExpect(jsonPath("$.erros.mes").value("Obrigatório."));
    }

    @Test
    void validacaoDeParametroApontaOCampo() throws Exception {
        problema(mvc.perform(get("/teste/positivo/-1")), 400, CAMPOS_INVALIDOS)
                .andExpect(jsonPath("$.erros.id").exists());
    }

    @Test
    void errosDoSpringMvcSaemEmPortugues() throws Exception {
        problema(mvc.perform(get("/rota-que-nao-existe")), 404, "Não encontrado.");
        problema(mvc.perform(delete("/teste/conflito").with(csrf())), 405, "Método não permitido.");
        problema(mvc.perform(post("/teste/corpo").with(csrf())
                .contentType(MediaType.TEXT_PLAIN).content("x")), 415, "Formato não suportado.");
    }

    /**
     * Upload acima de {@code spring.servlet.multipart.max-file-size}. A causa é uma
     * {@code IllegalStateException} do Tomcat, e o Spring também procura handler pela
     * causa: sem um handler próprio, o {@link EntidadeExceptionHandler} respondia 409.
     */
    @Test
    void uploadGrandeDemaisResponde413() throws Exception {
        problema(mvc.perform(get("/teste/upload-grande")), 413, "Arquivo grande demais.");
    }

    private static ResultActions problema(ResultActions resposta, int status, String detalhe) throws Exception {
        return resposta
                .andExpect(status().is(status))
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.status").value(status))
                .andExpect(jsonPath("$.detail").value(detalhe))
                .andExpect(jsonPath("$.trace").doesNotExist())
                .andExpect(jsonPath("$.exception").doesNotExist())
                .andExpect(content().string(not(containsString("segredo"))));
    }

    record CorpoDto(@NotBlank(message = "Informe o nome.") String nome, @NotNull @Positive BigDecimal valor) {
    }

    @RestController
    @RequestMapping("/teste")
    static class ErrosDeTesteController {

        @GetMapping("/nao-encontrado")
        void naoEncontrado() {
            throw new RecursoNaoEncontradoException();
        }

        @GetMapping("/conflito")
        void conflito() {
            throw new ConflitoException("E-mail já cadastrado.");
        }

        @GetMapping("/regra")
        void regra() {
            throw new RegraDeNegocioException("Categoria inválida.", Map.of("categoriaId", "Categoria não encontrada."));
        }

        @GetMapping("/argumento")
        void argumento() {
            throw new IllegalArgumentException("segredo: categoria 42 é do usuário 7");
        }

        @GetMapping("/estado")
        void estado() {
            throw new IllegalStateException("segredo: status PROCESSANDO");
        }

        @GetMapping("/integridade")
        void integridade() {
            throw new DataIntegrityViolationException("segredo: uk_usuario_email");
        }

        @GetMapping("/inesperado")
        void inesperado() {
            throw new RuntimeException("segredo: NullPointerException em com.expensa");
        }

        @GetMapping("/negado")
        void negado() {
            throw new AccessDeniedException("segredo");
        }

        @GetMapping("/upload-grande")
        void uploadGrande() {
            // A mesma cadeia que o Tomcat produz (ver o log de um upload de 6 MB).
            throw new MaxUploadSizeExceededException(5L * 1024 * 1024, new IllegalStateException(
                    new FileSizeLimitExceededException("segredo: The field audio exceeds", 6_000_000, 5_242_880)));
        }

        @PostMapping("/corpo")
        void corpo(@Valid @RequestBody CorpoDto corpo) {
        }

        @GetMapping("/mes")
        void mes(@RequestParam YearMonth mes) {
        }

        @GetMapping("/positivo/{id}")
        void positivo(@PathVariable @Positive Long id) {
        }
    }
}
