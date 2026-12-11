package com.expensa.backend.ingestao;

import com.expensa.backend.TestcontainersConfiguration;
import com.expensa.backend.categoria.CategoriaEntity;
import com.expensa.backend.categoria.CategoriaRepository;
import com.expensa.backend.comum.erro.excecoes.MuitasRequisicoesException;
import com.expensa.backend.ingestao.mensagens.MensagemService;
import com.expensa.backend.ingestao.processamento.LimpezaDeMensagens;
import com.expensa.backend.ingestao.processamento.ProcessadorDeMensagem;
import com.expensa.backend.ingestao.processamento.ProcessarMensagemJob;
import com.expensa.backend.ingestao.processamento.ProcessarMensagemRequest;
import com.expensa.backend.suporte.Audios;
import com.expensa.backend.suporte.ContaDeTeste;
import com.expensa.backend.suporte.Navegador;
import com.jayway.jsonpath.JsonPath;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasKey;
import static org.hamcrest.Matchers.startsWith;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Mensagens e rascunhos com a fila desligada: o teste roda o job na mão
 * ({@link #processar}), sem esperar o JobRunr. O caminho pela fila de verdade está
 * no {@code FilaDeMensagensTests}.
 */
@SpringBootTest(properties = "jobrunr.background-job-server.enabled=false")
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class MensagemERascunhoTests {

    private static final long MERCADO = 2;

    @Autowired
    MockMvc mvc;

    @Autowired
    ProcessarMensagemJob job;

    @Autowired
    LimpezaDeMensagens limpeza;

    @Autowired
    CategoriaRepository categorias;

    @Autowired
    JdbcTemplate jdbc;

    @Autowired
    MensagemService mensagemService;

    @MockitoSpyBean
    ProcessadorDeMensagem processador;

    ContaDeTeste ana;

    @BeforeEach
    void criarConta() throws Exception {
        ana = ContaDeTeste.criar(mvc);
    }

    // ── Envio ─────────────────────────────────────────────────────────────

    @Test
    void audioAceitoResponde202EmProcessando() throws Exception {
        enviarAudio(ana, Audios.webm(), "7")
                .andExpect(status().isAccepted())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.tipo").value("AUDIO"))
                .andExpect(jsonPath("$.status").value("PROCESSANDO"))
                .andExpect(jsonPath("$", hasKey("rascunho")))
                .andExpect(jsonPath("$.rascunho").isEmpty())
                .andExpect(jsonPath("$.erro").isEmpty());
    }

    @Test
    void aceitaWebmMp4EOggPeloConteudo() throws Exception {
        enviarAudio(ana, Audios.webm(), "3").andExpect(status().isAccepted());
        enviarAudio(ana, Audios.mp4(), "3").andExpect(status().isAccepted());
        enviarAudio(ana, Audios.ogg(), "3").andExpect(status().isAccepted());

        assertThat(jdbc.queryForList("select mime_type from anexo where usuario_id = ? order by id",
                String.class, ana.id())).containsExactly("audio/webm", "audio/mp4", "audio/ogg");
    }

    @Test
    void recusaArquivoQueNaoEAudioMesmoComOTipoDeclarado() throws Exception {
        enviarAudio(ana, Audios.pngDisfarcado(), "3")
                .andExpect(status().isUnsupportedMediaType())
                .andExpect(jsonPath("$.detail").value(startsWith("Formato de áudio não suportado")));
    }

    @Test
    void recusaAudioLongoESemArquivo() throws Exception {
        enviarAudio(ana, Audios.webm(), "61")
                .andExpect(status().isContentTooLarge())
                .andExpect(jsonPath("$.detail").value("O áudio pode ter no máximo 60 segundos."));
        ana.navegador().enviarArquivo("/api/mensagens", null, Map.of("duracaoSegundos", "3"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erros.audio").value("Envie o áudio."));
    }

    @Test
    void textoVazioResponde400() throws Exception {
        ana.navegador().postJson("/api/mensagens", "{\"texto\": \"  \"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erros.texto").value("Escreva a despesa."));
    }

    @Test
    void limitaEnviosPorMinuto() throws Exception {
        for (int i = 0; i < 10; i++) {
            enviarTexto(ana, "café 5 reais").andExpect(status().isAccepted());
        }
        enviarTexto(ana, "café 5 reais")
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.detail").value(startsWith("Muitos envios seguidos")));
    }

    /**
     * O limite era "conta e depois insere", sem lock: envios simultâneos liam a
     * mesma contagem e passavam todos. Aqui 15 saem juntos e só 10 podem entrar.
     */
    @Test
    void limiteValeTambemParaEnviosSimultaneos() throws Exception {
        int tentativas = 15;
        var largada = new CountDownLatch(1);
        List<Future<Boolean>> resultados = new ArrayList<>();
        try (var threads = Executors.newFixedThreadPool(tentativas)) {
            for (int i = 0; i < tentativas; i++) {
                resultados.add(threads.submit(() -> {
                    largada.await();
                    try {
                        mensagemService.enviarTexto(ana.id(), "café 5 reais");
                        return true;
                    } catch (MuitasRequisicoesException recusado) {
                        return false;
                    }
                }));
            }
            largada.countDown();
            long aceitos = 0;
            for (Future<Boolean> resultado : resultados) {
                if (resultado.get(30, TimeUnit.SECONDS)) {
                    aceitos++;
                }
            }

            assertThat(aceitos).isEqualTo(10);
        }
    }

    // ── Processamento e consulta ──────────────────────────────────────────

    @Test
    void depoisDeProcessadaAMensagemTrazORascunho() throws Exception {
        long mensagem = id(enviarAudio(ana, Audios.webm(), "7"));
        processar(mensagem, ana);

        ana.navegador().get("/api/mensagens/" + mensagem)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("RASCUNHO"))
                .andExpect(jsonPath("$.rascunho.id").isNumber())
                .andExpect(jsonPath("$.rascunho.valor").value(42.9))
                .andExpect(jsonPath("$.rascunho.descricao").value("Mercado"))
                .andExpect(jsonPath("$.rascunho.categoria.id").value(MERCADO))
                .andExpect(jsonPath("$.rascunho.categoria.nome").value("Mercado"))
                .andExpect(jsonPath("$.rascunho.formaPagamento").value("PIX"))
                .andExpect(jsonPath("$.rascunho", hasKey("conta")))
                .andExpect(jsonPath("$.rascunho.dataHora").value(startsWith("20")))
                .andExpect(jsonPath("$.rascunho.confianca").value(0.9))
                .andExpect(jsonPath("$.rascunho.duracaoAudioSegundos").value(7));
    }

    @Test
    void falhaNaLeituraViraErroComTextoParaOUsuario() throws Exception {
        doThrow(new IllegalStateException("provedor fora do ar: chave sk-123")).when(processador).ler(any());
        long mensagem = id(enviarAudio(ana, Audios.webm(), "7"));
        processar(mensagem, ana);

        ana.navegador().get("/api/mensagens/" + mensagem)
                .andExpect(jsonPath("$.status").value("ERRO"))
                .andExpect(jsonPath("$.erro").value(startsWith("Não consegui entender")))
                .andExpect(jsonPath("$.rascunho").isEmpty());
        assertThat(anexosDa(mensagem)).isZero();
    }

    // ── Confirmar e descartar ─────────────────────────────────────────────

    @Test
    void confirmarCriaOLancamentoEApagaRascunhoEAudio() throws Exception {
        long mensagem = id(enviarAudio(ana, Audios.webm(), "7"));
        processar(mensagem, ana);
        long rascunho = rascunhoDa(ana, mensagem);

        String corpo = ana.navegador().postJson("/api/rascunhos/" + rascunho + "/confirmar", confirmacao(MERCADO))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.valor").value(42.9))
                .andExpect(jsonPath("$.descricao").value("Mercado Bom Preço"))
                .andExpect(jsonPath("$.categoria.id").value(MERCADO))
                .andExpect(jsonPath("$.conta").value("Nubank 4421"))
                .andExpect(jsonPath("$.dataHora").value("2025-03-13T08:12:00-03:00"))
                .andExpect(jsonPath("$.origem").value("AUDIO"))
                .andExpect(jsonPath("$.duracaoAudioSegundos").value(7))
                .andReturn().getResponse().getContentAsString();
        Number transacao = JsonPath.read(corpo, "$.id");

        ana.navegador().get("/api/transacoes/" + transacao).andExpect(status().isOk());
        ana.navegador().get("/api/mensagens/" + mensagem)
                .andExpect(jsonPath("$.status").value("CONFIRMADA"))
                .andExpect(jsonPath("$.rascunho").isEmpty());
        assertThat(anexosDa(mensagem)).isZero();

        // De novo: o rascunho não existe mais.
        ana.navegador().postJson("/api/rascunhos/" + rascunho + "/confirmar", confirmacao(MERCADO))
                .andExpect(status().isNotFound());
    }

    @Test
    void confirmarValidaDeNovoNoServidor() throws Exception {
        var bruno = ContaDeTeste.criar(mvc);
        long academiaDoBruno = categorias.save(new CategoriaEntity(bruno.id(), "Academia")).getId();
        long mensagem = id(enviarAudio(ana, Audios.webm(), "7"));
        processar(mensagem, ana);
        long rascunho = rascunhoDa(ana, mensagem);

        ana.navegador().postJson("/api/rascunhos/" + rascunho + "/confirmar", confirmacao(academiaDoBruno))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erros.categoriaId").value("Categoria não encontrada."));
        ana.navegador().postJson("/api/rascunhos/" + rascunho + "/confirmar", """
                { "valor": -1, "descricao": "", "categoriaId": 2, "formaPagamento": null,
                  "conta": null, "dataHora": "2025-03-13T08:12:00-03:00" }
                """)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erros.valor").exists())
                .andExpect(jsonPath("$.erros.descricao").value("Informe o local."));
        // Três casas: recusado aqui, antes de chegar ao setScale(2, UNNECESSARY) da entidade.
        ana.navegador().postJson("/api/rascunhos/" + rascunho + "/confirmar", """
                { "valor": 10.555, "descricao": "Café", "categoriaId": 2, "formaPagamento": null,
                  "conta": null, "dataHora": "2025-03-13T08:12:00-03:00" }
                """)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erros.valor").value("Use no máximo duas casas decimais."));

        // Nada foi gravado: o rascunho continua lá.
        ana.navegador().get("/api/mensagens/" + mensagem).andExpect(jsonPath("$.status").value("RASCUNHO"));
    }

    @Test
    void descartarApagaRascunhoMensagemEAudio() throws Exception {
        long mensagem = id(enviarAudio(ana, Audios.webm(), "7"));
        processar(mensagem, ana);
        long rascunho = rascunhoDa(ana, mensagem);

        ana.navegador().delete("/api/rascunhos/" + rascunho).andExpect(status().isNoContent());

        ana.navegador().get("/api/mensagens/" + mensagem).andExpect(status().isNotFound());
        assertThat(anexosDa(mensagem)).isZero();
        ana.navegador().postJson("/api/rascunhos/" + rascunho + "/confirmar", confirmacao(MERCADO))
                .andExpect(status().isNotFound());
    }

    // ── Isolamento ────────────────────────────────────────────────────────

    @Test
    void outroUsuarioNaoVeNemMexeNaMensagemDaAna() throws Exception {
        var bruno = ContaDeTeste.criar(mvc);
        long mensagem = id(enviarAudio(ana, Audios.webm(), "7"));
        processar(mensagem, ana);
        long rascunho = rascunhoDa(ana, mensagem);

        bruno.navegador().get("/api/mensagens/" + mensagem)
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Mensagem não encontrada."));
        bruno.navegador().postJson("/api/rascunhos/" + rascunho + "/confirmar", confirmacao(MERCADO))
                .andExpect(status().isNotFound());
        bruno.navegador().delete("/api/rascunhos/" + rascunho).andExpect(status().isNotFound());

        // O job com o usuário errado também não acha a mensagem.
        job.run(new ProcessarMensagemRequest(mensagem, bruno.id()));

        ana.navegador().get("/api/mensagens/" + mensagem).andExpect(jsonPath("$.status").value("RASCUNHO"));
    }

    @Test
    void semSessaoResponde401() throws Exception {
        var anonimo = new Navegador(mvc);
        anonimo.get("/api/mensagens/1").andExpect(status().isUnauthorized());
        anonimo.get("/api/me");
        anonimo.enviarArquivo("/api/mensagens", Audios.webm(), Map.of()).andExpect(status().isUnauthorized());
    }

    // ── Limpeza ───────────────────────────────────────────────────────────

    @Test
    void limpezaApagaRascunhosEsquecidosEEncerraMensagensPresas() throws Exception {
        long esquecida = id(enviarAudio(ana, Audios.webm(), "7"));
        processar(esquecida, ana);
        long presa = id(enviarAudio(ana, Audios.webm(), "7"));
        jdbc.update("update mensagem set atualizado_em = now() - interval '8 days' where id = ?", esquecida);
        jdbc.update("update mensagem set atualizado_em = now() - interval '11 minutes' where id = ?", presa);

        limpeza.expirarRascunhos();
        limpeza.encerrarPresas();

        ana.navegador().get("/api/mensagens/" + esquecida).andExpect(status().isNotFound());
        ana.navegador().get("/api/mensagens/" + presa)
                .andExpect(jsonPath("$.status").value("ERRO"))
                .andExpect(jsonPath("$.erro").value(startsWith("Demorou demais")));
        assertThat(anexosDa(presa)).isZero();
    }

    // ── Apoio ─────────────────────────────────────────────────────────────

    private void processar(long mensagem, ContaDeTeste dono) {
        job.run(new ProcessarMensagemRequest(mensagem, dono.id()));
    }

    private static ResultActions enviarAudio(ContaDeTeste conta, org.springframework.mock.web.MockMultipartFile audio,
                                             String duracao) throws Exception {
        return conta.navegador().enviarArquivo("/api/mensagens", audio,
                Map.of("mimeType", "audio/webm", "duracaoSegundos", duracao));
    }

    private static ResultActions enviarTexto(ContaDeTeste conta, String texto) throws Exception {
        return conta.navegador().postJson("/api/mensagens", "{\"texto\": \"" + texto + "\"}");
    }

    private static long id(ResultActions resposta) throws Exception {
        Number id = JsonPath.read(resposta.andReturn().getResponse().getContentAsString(), "$.id");
        return id.longValue();
    }

    private static long rascunhoDa(ContaDeTeste conta, long mensagem) throws Exception {
        String corpo = conta.navegador().get("/api/mensagens/" + mensagem).andReturn().getResponse().getContentAsString();
        Number id = JsonPath.read(corpo, "$.rascunho.id");
        return id.longValue();
    }

    private int anexosDa(long mensagem) {
        Integer total = jdbc.queryForObject("select count(*) from anexo where mensagem_id = ?", Integer.class, mensagem);
        return total == null ? 0 : total;
    }

    private static String confirmacao(long categoriaId) {
        return """
                { "valor": 42.90, "descricao": " Mercado Bom Preço ", "categoriaId": %d,
                  "formaPagamento": "PIX", "conta": "Nubank 4421", "dataHora": "2025-03-13T08:12:00-03:00" }
                """.formatted(categoriaId);
    }
}
