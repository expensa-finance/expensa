package com.expensa.backend.orcamento;

import com.expensa.backend.TestcontainersConfiguration;
import com.expensa.backend.categoria.CategoriaEntity;
import com.expensa.backend.categoria.CategoriaRepository;
import com.expensa.backend.suporte.ContaDeTeste;
import com.expensa.backend.suporte.Navegador;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasKey;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * {@code GET} e {@code PUT /api/orcamento?mes=}: meta global e metas por categoria,
 * independentes entre si e por mês, com validação e isolamento entre usuários.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class OrcamentoControllerTests {

    private static final String MARCO = "/api/orcamento?mes=2025-03";
    private static final long ALIMENTACAO = 1;
    private static final long MERCADO = 2;
    private static final long TRANSPORTE = 3;

    @Autowired
    MockMvc mvc;

    @Autowired
    CategoriaRepository categorias;

    ContaDeTeste ana;

    @BeforeEach
    void criarConta() throws Exception {
        ana = ContaDeTeste.criar(mvc);
    }

    // ── Leitura ───────────────────────────────────────────────────────────

    @Test
    void mesSemMetasTemLimiteNuloEListaVazia() throws Exception {
        ana.navegador().get(MARCO)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mes").value("2025-03"))
                .andExpect(jsonPath("$", hasKey("limite")))
                .andExpect(jsonPath("$.limite").isEmpty())
                .andExpect(jsonPath("$.categorias", hasSize(0)));
    }

    // ── Gravação ──────────────────────────────────────────────────────────

    @Test
    void salvaMetaGlobalEPorCategoriaEDevolveOMesmoNoGet() throws Exception {
        salvar(ana, MARCO, 3000, "[{\"categoriaId\": 2, \"limite\": 800}, {\"categoriaId\": 1, \"limite\": 650.50}]")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.limite").value(3000))
                // Na ordem das categorias, não na ordem enviada.
                .andExpect(jsonPath("$.categorias[0].categoriaId").value(ALIMENTACAO))
                .andExpect(jsonPath("$.categorias[0].limite").value(650.5))
                .andExpect(jsonPath("$.categorias[1].categoriaId").value(MERCADO))
                .andExpect(jsonPath("$.categorias[1].limite").value(800));

        ana.navegador().get(MARCO)
                .andExpect(jsonPath("$.limite").value(3000))
                .andExpect(jsonPath("$.categorias", hasSize(2)));
    }

    @Test
    void respostaDoPutSaiComDuasCasasComoOGet() throws Exception {
        // O jsonPath lê 600.5 e 600.50 como o mesmo número: por isso o texto cru.
        salvar(ana, MARCO, 1500, "[{\"categoriaId\": 2, \"limite\": 600.5}]")
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("\"limite\":1500.00")))
                .andExpect(content().string(containsString("\"limite\":600.50")));
    }

    @Test
    void putSubstituiAsMetasDoMes() throws Exception {
        salvar(ana, MARCO, 3000, "[{\"categoriaId\": 1, \"limite\": 600}, {\"categoriaId\": 2, \"limite\": 800}]");

        // Alimentação muda de valor, Mercado sai, Transporte entra.
        salvar(ana, MARCO, 2500, "[{\"categoriaId\": 1, \"limite\": 700}, {\"categoriaId\": 3, \"limite\": 200}]")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.limite").value(2500))
                .andExpect(jsonPath("$.categorias", hasSize(2)))
                .andExpect(jsonPath("$.categorias[0].categoriaId").value(ALIMENTACAO))
                .andExpect(jsonPath("$.categorias[0].limite").value(700))
                .andExpect(jsonPath("$.categorias[1].categoriaId").value(TRANSPORTE));
    }

    @Test
    void limiteNuloRemoveSoAMetaGlobal() throws Exception {
        salvar(ana, MARCO, 3000, "[{\"categoriaId\": 1, \"limite\": 600}]");

        salvar(ana, MARCO, null, "[{\"categoriaId\": 1, \"limite\": 600}]")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.limite").isEmpty())
                .andExpect(jsonPath("$.categorias", hasSize(1)));
    }

    @Test
    void listaVaziaRemoveAsMetasPorCategoria() throws Exception {
        salvar(ana, MARCO, 3000, "[{\"categoriaId\": 1, \"limite\": 600}]");

        salvar(ana, MARCO, 3000, "[]")
                .andExpect(jsonPath("$.limite").value(3000))
                .andExpect(jsonPath("$.categorias", hasSize(0)));
    }

    @Test
    void metaPorCategoriaSemMetaGlobal() throws Exception {
        salvar(ana, MARCO, null, "[{\"categoriaId\": 3, \"limite\": 150}]")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.limite").isEmpty())
                .andExpect(jsonPath("$.categorias[0].categoriaId").value(TRANSPORTE));
    }

    @Test
    void cadaMesTemAsPropriasMetas() throws Exception {
        salvar(ana, MARCO, 3000, "[{\"categoriaId\": 1, \"limite\": 600}]");

        ana.navegador().get("/api/orcamento?mes=2025-04")
                .andExpect(jsonPath("$.limite").isEmpty())
                .andExpect(jsonPath("$.categorias", hasSize(0)));
    }

    @Test
    void aceitaCategoriaDoProprioUsuario() throws Exception {
        long pets = categorias.save(new CategoriaEntity(ana.id(), "Pets")).getId();

        salvar(ana, MARCO, null, "[{\"categoriaId\": " + pets + ", \"limite\": 90}]")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.categorias[0].categoriaId").value(pets));
    }

    // ── Validação ─────────────────────────────────────────────────────────

    @Test
    void recusaCategoriaDeOutroUsuarioInexistenteOuRepetida() throws Exception {
        var bruno = ContaDeTeste.criar(mvc);
        long academiaDoBruno = categorias.save(new CategoriaEntity(bruno.id(), "Academia")).getId();

        salvar(ana, MARCO, 3000, "[{\"categoriaId\": " + academiaDoBruno + ", \"limite\": 100},"
                + " {\"categoriaId\": 999999, \"limite\": 100},"
                + " {\"categoriaId\": 1, \"limite\": 100},"
                + " {\"categoriaId\": 1, \"limite\": 200}]")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erros['categorias.0.categoriaId']").value("Categoria não encontrada."))
                .andExpect(jsonPath("$.erros['categorias.1.categoriaId']").value("Categoria não encontrada."))
                .andExpect(jsonPath("$.erros['categorias.3.categoriaId']").value("Categoria repetida."));

        // Nada foi gravado: nem a meta global do mesmo PUT.
        ana.navegador().get(MARCO).andExpect(jsonPath("$.limite").isEmpty());
    }

    @Test
    void recusaValoresInvalidos() throws Exception {
        salvar(ana, MARCO, 0, "[]")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erros.limite").value("O valor precisa ser maior que zero."));
        ana.navegador().putJson(MARCO, "{\"limite\": 10.555, \"categorias\": []}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erros.limite").value("Use no máximo duas casas decimais."));
        ana.navegador().putJson(MARCO, "{\"limite\": 10000000000, \"categorias\": []}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erros.limite").exists());
        salvar(ana, MARCO, 100, "[{\"categoriaId\": 1, \"limite\": -5}]")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erros['categorias.0.limite']").value("O valor precisa ser maior que zero."));
        ana.navegador().putJson(MARCO, "{\"limite\": 100}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erros.categorias").exists());
    }

    @Test
    void mesInvalidoOuAusenteResponde400() throws Exception {
        ana.navegador().get("/api/orcamento?mes=2025-13")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erros.mes").value("Valor inválido."));
        ana.navegador().get("/api/orcamento")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erros.mes").value("Obrigatório."));
    }

    // ── Isolamento e segurança ────────────────────────────────────────────

    @Test
    void metasDeUmUsuarioNaoAparecemNemMudamParaOutro() throws Exception {
        var bruno = ContaDeTeste.criar(mvc);
        salvar(ana, MARCO, 3000, "[{\"categoriaId\": 1, \"limite\": 600}]");

        bruno.navegador().get(MARCO)
                .andExpect(jsonPath("$.limite").isEmpty())
                .andExpect(jsonPath("$.categorias", hasSize(0)));

        salvar(bruno, MARCO, 100, "[]").andExpect(status().isOk());
        ana.navegador().get(MARCO)
                .andExpect(jsonPath("$.limite").value(3000))
                .andExpect(jsonPath("$.categorias", hasSize(1)));
    }

    @Test
    void semSessaoResponde401ESemCsrfResponde403() throws Exception {
        new Navegador(mvc).get(MARCO).andExpect(status().isUnauthorized());
        ana.navegador().putJsonSemCsrf(MARCO, "{\"limite\": 100, \"categorias\": []}")
                .andExpect(status().isForbidden());
    }

    // ── Apoio ─────────────────────────────────────────────────────────────

    private static ResultActions salvar(ContaDeTeste conta, String url, Number limite, String categorias)
            throws Exception {
        return conta.navegador().putJson(url, """
                { "limite": %s, "categorias": %s }
                """.formatted(limite, categorias));
    }
}
