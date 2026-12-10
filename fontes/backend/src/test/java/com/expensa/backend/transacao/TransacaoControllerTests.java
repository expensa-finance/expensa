package com.expensa.backend.transacao;

import com.expensa.backend.TestcontainersConfiguration;
import com.expensa.backend.categoria.CategoriaRepository;
import com.expensa.backend.comum.tempo.FusoHorario;
import com.expensa.backend.mensagem.MensagemEntity;
import com.expensa.backend.suporte.ContaDeTeste;
import com.expensa.backend.suporte.Navegador;
import com.expensa.backend.transacao.enums.TipoTransacaoEnum;
import jakarta.persistence.EntityManager;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDateTime;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.support.TransactionTemplate;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasKey;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * {@code GET /api/transacoes} e {@code GET /api/transacoes/{id}}: mês no fuso de
 * Brasília, filtros, busca e isolamento entre usuários, com o banco de verdade.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class TransacaoControllerTests {

    private static final long ALIMENTACAO = 1;
    private static final long MERCADO = 2;
    private static final long TRANSPORTE = 3;

    @Autowired
    MockMvc mvc;

    @Autowired
    EntityManager em;

    @Autowired
    TransactionTemplate transacao;

    @Autowired
    CategoriaRepository categorias;

    ContaDeTeste ana;
    long cafe;
    long mercado;
    long uber;
    long padariaDeFevereiro;

    /** Março de 2025 da Ana. Horários no fuso de Brasília. */
    @BeforeEach
    void lancamentosDaAna() throws Exception {
        ana = ContaDeTeste.criar(mvc);
        cafe = lancar(ana.id(), ALIMENTACAO, "24.90", "Café Pão Quente", "2025-03-13T08:12", null);
        mercado = lancar(ana.id(), MERCADO, "1842.60", "Mercado Bom Preço", "2025-03-20T18:00", 7);
        // 00:30 do dia 1º em Brasília é 03:30 em UTC: ainda é março.
        uber = lancar(ana.id(), TRANSPORTE, "31.50", "Uber", "2025-03-01T00:30", null);
        // 23:30 do dia 28 em Brasília já é 1º de março em UTC: precisa cair em fevereiro.
        padariaDeFevereiro = lancar(ana.id(), ALIMENTACAO, "10.00", "Padaria", "2025-02-28T23:30", null);
    }

    // ── Lista do mês ──────────────────────────────────────────────────────

    @Test
    void listaOMesNoFusoDeBrasiliaDoMaisRecenteParaOMaisAntigo() throws Exception {
        listar("?mes=2025-03")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].id", contains((int) mercado, (int) cafe, (int) uber)));

        listar("?mes=2025-02")
                .andExpect(jsonPath("$[*].id", contains((int) padariaDeFevereiro)));
    }

    @Test
    void respostaTemOFormatoDoSchemaDoFront() throws Exception {
        listar("?mes=2025-03")
                // Lançamento digitado: chaves nulas presentes, data com o offset de Brasília.
                .andExpect(jsonPath("$[1].tipo").value("DESPESA"))
                .andExpect(jsonPath("$[1].valor").value(24.9))
                .andExpect(jsonPath("$[1].descricao").value("Café Pão Quente"))
                .andExpect(jsonPath("$[1].categoria.id").value(ALIMENTACAO))
                .andExpect(jsonPath("$[1].categoria.nome").value("Alimentação"))
                .andExpect(jsonPath("$[1].dataHora").value("2025-03-13T08:12:00-03:00"))
                .andExpect(jsonPath("$[1].origem").value("MANUAL"))
                .andExpect(jsonPath("$[1]", hasKey("formaPagamento")))
                .andExpect(jsonPath("$[1]", hasKey("conta")))
                .andExpect(jsonPath("$[1]", hasKey("duracaoAudioSegundos")))
                .andExpect(jsonPath("$[1].duracaoAudioSegundos").isEmpty())
                // Lançamento por voz: origem e duração vêm da mensagem.
                .andExpect(jsonPath("$[0].origem").value("AUDIO"))
                .andExpect(jsonPath("$[0].duracaoAudioSegundos").value(7))
                .andExpect(jsonPath("$[0].valor").value(1842.6));
    }

    @Test
    void semMesUsaOMesAtual() throws Exception {
        long agora = lancar(ana.id(), ALIMENTACAO, "5.00", "Agora", null, null);

        listar("").andExpect(jsonPath("$[*].id", contains((int) agora)));
    }

    // ── Filtros ───────────────────────────────────────────────────────────

    @Test
    void filtraPorCategoria() throws Exception {
        listar("?mes=2025-03&categoriaId=" + MERCADO)
                .andExpect(jsonPath("$[*].id", contains((int) mercado)));
    }

    @Test
    void buscaPelaDescricaoSemDiferenciarAcentoNemMaiuscula() throws Exception {
        buscando("cafe").andExpect(jsonPath("$[*].id", contains((int) cafe)));
        buscando("PÃO").andExpect(jsonPath("$[*].id", contains((int) cafe)));
        buscando("  bom preco ").andExpect(jsonPath("$[*].id", contains((int) mercado)));
    }

    @Test
    void buscaPeloValorComoNoFront() throws Exception {
        buscando("24,90").andExpect(jsonPath("$[*].id", contains((int) cafe)));
        buscando("24.90").andExpect(jsonPath("$[*].id", contains((int) cafe)));
        buscando("R$ 24").andExpect(jsonPath("$[*].id", contains((int) cafe)));
        buscando("1.842,60").andExpect(jsonPath("$[*].id", contains((int) mercado)));
    }

    @Test
    void caracteresDoLikeSaoTextoComum() throws Exception {
        buscando("%").andExpect(jsonPath("$", hasSize(0)));
        buscando("_").andExpect(jsonPath("$", hasSize(0)));
    }

    // ── Isolamento ────────────────────────────────────────────────────────

    @Test
    void outroUsuarioNaoVeOsLancamentosDaAna() throws Exception {
        var bruno = ContaDeTeste.criar(mvc);

        bruno.navegador().get("/api/transacoes?mes=2025-03")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));
        bruno.navegador().get("/api/transacoes/" + cafe)
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Não encontrado."));

        ana.navegador().get("/api/transacoes/" + cafe)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(cafe));
    }

    @Test
    void idInexistenteResponde404() throws Exception {
        ana.navegador().get("/api/transacoes/999999999").andExpect(status().isNotFound());
    }

    // ── Entrada inválida e sem sessão ─────────────────────────────────────

    @Test
    void parametrosInvalidosApontamOCampo() throws Exception {
        listar("?mes=2025-13").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erros.mes").value("Valor inválido."));
        listar("?busca=" + "a".repeat(101)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erros.busca").value("Busca longa demais."));
        ana.navegador().get("/api/transacoes/abc").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erros.id").value("Valor inválido."));
    }

    @Test
    void semSessaoResponde401() throws Exception {
        new Navegador(mvc).get("/api/transacoes").andExpect(status().isUnauthorized());
        new Navegador(mvc).get("/api/transacoes/" + cafe).andExpect(status().isUnauthorized());
    }

    // ── Apoio ─────────────────────────────────────────────────────────────

    private ResultActions listar(String parametros) throws Exception {
        return ana.navegador().get("/api/transacoes" + parametros);
    }

    private ResultActions buscando(String busca) throws Exception {
        // O MockMvc já codifica a URL: o termo vai cru, como o usuário digitou.
        return ana.navegador().get("/api/transacoes?mes=2025-03&busca=" + busca);
    }

    /**
     * Grava um lançamento direto no banco (ainda não há rota para criar).
     *
     * @param dataHoraBrasilia {@code AAAA-MM-DDTHH:MM} no fuso de Brasília; nulo = agora
     * @param duracaoAudio com valor, o lançamento vem de uma mensagem de áudio
     */
    private long lancar(Long usuarioId, long categoriaId, String valor, String descricao,
                        String dataHoraBrasilia, Integer duracaoAudio) {
        Instant dataHora = dataHoraBrasilia == null
                ? Instant.now()
                : LocalDateTime.parse(dataHoraBrasilia).atZone(FusoHorario.BRASIL).toInstant();
        return transacao.execute(status -> {
            MensagemEntity mensagem = null;
            if (duracaoAudio != null) {
                mensagem = MensagemEntity.deAudio(usuarioId, duracaoAudio);
                mensagem.marcarRascunho();
                mensagem.marcarConfirmada();
                em.persist(mensagem);
            }
            var lancamento = new TransacaoEntity(usuarioId, mensagem, categorias.getReferenceById(categoriaId),
                    TipoTransacaoEnum.DESPESA, new BigDecimal(valor), descricao, dataHora);
            em.persist(lancamento);
            return lancamento.getId();
        });
    }
}
