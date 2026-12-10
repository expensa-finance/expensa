package com.expensa.backend.ingestao;

import ch.qos.logback.classic.Level;
import ch.qos.logback.classic.Logger;
import ch.qos.logback.classic.spi.ILoggingEvent;
import ch.qos.logback.core.read.ListAppender;
import com.expensa.backend.TestcontainersConfiguration;
import com.expensa.backend.ingestao.processamento.ProcessarMensagemJob;
import com.expensa.backend.ingestao.processamento.ProcessarMensagemRequest;
import com.expensa.backend.suporte.Audios;
import com.expensa.backend.suporte.ContaDeTeste;
import com.jayway.jsonpath.JsonPath;
import com.openai.core.http.Headers;
import com.openai.errors.BadRequestException;
import com.openai.errors.InternalServerException;
import com.openai.errors.OpenAIIoException;
import com.openai.errors.RateLimitException;
import com.openai.errors.UnauthorizedException;
import com.openai.errors.UnexpectedStatusCodeException;
import com.openai.models.ErrorObject;
import java.math.BigDecimal;
import java.net.SocketTimeoutException;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Stream;
import org.jobrunr.jobs.Job;
import org.jobrunr.jobs.JobDetails;
import org.jobrunr.jobs.context.JobContext;
import org.jobrunr.server.runner.ThreadLocalJobContext;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;
import org.slf4j.LoggerFactory;
import org.springframework.ai.audio.transcription.AudioTranscriptionPrompt;
import org.springframework.ai.audio.transcription.TranscriptionModel;
import org.springframework.ai.chat.messages.AssistantMessage;
import org.springframework.ai.chat.metadata.ChatGenerationMetadata;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.chat.model.ChatResponse;
import org.springframework.ai.chat.model.Generation;
import org.springframework.ai.chat.prompt.Prompt;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import tools.jackson.databind.json.JsonMapper;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Cada tipo de falha da OpenAI vai para o estado, o texto e o log certos.
 * O servidor da fila fica desligado: a tentativa é o {@link JobContext} posto na thread.
 */
@SpringBootTest(properties = {
        "jobrunr.background-job-server.enabled=false",
        "spring.ai.openai.api-key=sk-teste"
})
@ActiveProfiles("ia")
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class FalhasDaIaTests {

    private static final String TEXTO = "Gastei quarenta e dois no mercado";
    private static final String RESPOSTA = "Padaria do Centro";
    private static final String CHAVE = "Incorrect API key provided: sk-abc123";
    private static final Logger LOGGER = (Logger) LoggerFactory.getLogger(ProcessarMensagemJob.class);
    private static final ListAppender<ILoggingEvent> LOGS = new ListAppender<>();

    @Autowired
    MockMvc mvc;

    @Autowired
    ProcessarMensagemJob job;

    @Autowired
    JdbcTemplate jdbc;

    @Autowired
    JsonMapper json;

    @MockitoBean
    ChatModel chat;

    @MockitoBean
    TranscriptionModel transcricao;

    private ContaDeTeste ana;

    @BeforeEach
    void conta() throws Exception {
        if (!LOGGER.isAttached(LOGS)) {
            LOGS.start();
            LOGGER.addAppender(LOGS);
        }
        LOGS.list.clear();
        ana = ContaDeTeste.criar(mvc);
    }

    static Stream<RuntimeException> temporarios() {
        return Stream.of(
                servidor(503),
                inesperado(408),
                inesperado(409),
                limite("rate_limit_error", "rate_limit_exceeded", "tente depois"),
                new OpenAIIoException("conexao caiu"),
                new RuntimeException(new SocketTimeoutException("demorou")));
    }

    @ParameterizedTest
    @MethodSource("temporarios")
    void falhaTemporariaNaPrimeiraTentativaDeixaProcessando(RuntimeException erro) throws Exception {
        when(chat.call(any(Prompt.class))).thenThrow(erro);
        long mensagem = enviar(TEXTO);

        assertThatThrownBy(() -> comFalhas(0, () -> job.run(new ProcessarMensagemRequest(mensagem, ana.id()))))
                .hasMessage("falha temporaria");

        assertThat(statusDa(mensagem)).isEqualTo("PROCESSANDO");
        assertThat(rascunhosDa(mensagem)).isZero();
        verify(chat, times(1)).call(any(Prompt.class));
        assertThat(logs()).doesNotContain(TEXTO).doesNotContain("demorou").doesNotContain("conexao caiu");
    }

    @Test
    void servicoForaNaPrimeiraESucessoNaSegunda() throws Exception {
        when(chat.call(any(Prompt.class))).thenAnswer(invocacao -> {
            assertThat(TransactionSynchronizationManager.isActualTransactionActive()).isFalse();
            throw servidor(503);
        }).thenAnswer(invocacao -> {
            assertThat(TransactionSynchronizationManager.isActualTransactionActive()).isFalse();
            return resposta();
        });
        long mensagem = enviar(TEXTO);

        assertThatThrownBy(() -> comFalhas(0, () -> job.run(new ProcessarMensagemRequest(mensagem, ana.id()))))
                .hasMessage("falha temporaria");
        assertThat(statusDa(mensagem)).isEqualTo("PROCESSANDO");

        comFalhas(1, () -> job.run(new ProcessarMensagemRequest(mensagem, ana.id())));

        assertThat(statusDa(mensagem)).isEqualTo("RASCUNHO");
        verify(chat, times(2)).call(any(Prompt.class));
        assertThat(logs()).doesNotContain(TEXTO).doesNotContain(RESPOSTA);
    }

    @Test
    void semContextoAFalhaTemporariaViraErro() throws Exception {
        when(chat.call(any(Prompt.class))).thenThrow(servidor(503));
        long mensagem = enviar(TEXTO);

        job.run(new ProcessarMensagemRequest(mensagem, ana.id()));

        assertThat(statusDa(mensagem)).isEqualTo("ERRO");
        assertThat(erroDa(mensagem)).isEqualTo("Não consegui processar agora. Tente de novo em instantes.");
        verify(chat, times(1)).call(any(Prompt.class));
    }

    @Test
    void semCreditoMarcaErroNaPrimeiraELogaOCodigo() throws Exception {
        when(chat.call(any(Prompt.class))).thenThrow(
                limite("insufficient_quota", "credit_balance_exhausted", CHAVE));
        long mensagem = enviar(TEXTO);

        job.run(new ProcessarMensagemRequest(mensagem, ana.id()));

        assertThat(statusDa(mensagem)).isEqualTo("ERRO");
        assertThat(erroDa(mensagem)).isEqualTo("Não consegui processar agora. Tente de novo em instantes.");
        verify(chat, times(1)).call(any(Prompt.class));
        assertThat(logs()).contains("credit_balance_exhausted").contains("insufficient_quota").contains("429");
        assertThat(LOGS.list).anyMatch(evento -> evento.getLevel() == Level.ERROR);
        assertSemSegredo();
    }

    @Test
    void chaveInvalidaNaoVazaAMensagemDoProvedor() throws Exception {
        when(chat.call(any(Prompt.class))).thenThrow(UnauthorizedException.builder()
                .headers(Headers.builder().build())
                .error(erro("invalid_request_error", "invalid_api_key", CHAVE))
                .build());
        long mensagem = enviar(TEXTO);

        job.run(new ProcessarMensagemRequest(mensagem, ana.id()));

        assertThat(erroDa(mensagem)).isEqualTo("Não consegui processar agora. Tente de novo em instantes.");
        assertThat(logs()).contains("UnauthorizedException").contains("401").contains("invalid_api_key");
        assertThat(LOGS.list).anyMatch(evento -> evento.getLevel() == Level.ERROR);
        assertSemSegredo();
    }

    @Test
    void pedidoInvalidoNoChatEErroDeConfiguracao() throws Exception {
        when(chat.call(any(Prompt.class))).thenThrow(BadRequestException.builder()
                .headers(Headers.builder().build())
                .error(erro("invalid_request_error", "invalid_json", "schema recusado " + RESPOSTA))
                .build());
        long mensagem = enviar(TEXTO);

        job.run(new ProcessarMensagemRequest(mensagem, ana.id()));

        assertThat(erroDa(mensagem)).isEqualTo("Não consegui processar agora. Tente de novo em instantes.");
        verify(chat, times(1)).call(any(Prompt.class));
        assertThat(LOGS.list).anyMatch(evento -> evento.getLevel() == Level.ERROR);
        assertThat(logs()).doesNotContain(RESPOSTA);
        assertSemSegredo();
    }

    @Test
    void pedidoInvalidoNaTranscricaoEErroDeLeitura() throws Exception {
        when(transcricao.call(any(AudioTranscriptionPrompt.class))).thenThrow(BadRequestException.builder()
                .headers(Headers.builder().build())
                .error(erro("invalid_request_error", "audio_too_short", TEXTO))
                .build());
        long mensagem = enviarAudio();

        job.run(new ProcessarMensagemRequest(mensagem, ana.id()));

        assertThat(erroDa(mensagem)).isEqualTo("Não consegui entender. Tente de novo, falando o valor e o local.");
        assertThat(anexosDa(mensagem)).isZero();
        verify(chat, never()).call(any(Prompt.class));
        assertThat(LOGS.list).anyMatch(evento -> evento.getLevel() == Level.WARN);
        assertThat(LOGS.list).noneMatch(evento -> evento.getLevel() == Level.ERROR);
        assertThat(logs()).contains("BadRequestException").contains("400").doesNotContain(TEXTO);
        assertSemSegredo();
    }

    @Test
    void respostaQueNaoEJsonViraErroDeLeitura() throws Exception {
        when(chat.call(any(Prompt.class))).thenReturn(
                new ChatResponse(List.of(new Generation(new AssistantMessage("não sei")))));
        long mensagem = enviar(TEXTO);

        job.run(new ProcessarMensagemRequest(mensagem, ana.id()));

        assertThat(erroDa(mensagem)).isEqualTo("Não consegui entender. Tente de novo, falando o valor e o local.");
        assertThat(rascunhosDa(mensagem)).isZero();
        assertThat(logs()).doesNotContain("não sei").doesNotContain(TEXTO);
        assertSemSegredo();
    }

    @Test
    void recusaDoModeloViraErroDeLeitura() throws Exception {
        var meta = ChatGenerationMetadata.builder().finishReason("refusal").build();
        when(chat.call(any(Prompt.class))).thenReturn(
                new ChatResponse(List.of(new Generation(new AssistantMessage("não posso ajudar"), meta))));
        long mensagem = enviar(TEXTO);

        job.run(new ProcessarMensagemRequest(mensagem, ana.id()));

        assertThat(erroDa(mensagem)).isEqualTo("Não consegui entender. Tente de novo, falando o valor e o local.");
        assertThat(logs()).doesNotContain("não posso ajudar");
        assertSemSegredo();
    }

    @Test
    void mensagemDeOutroUsuarioNaoChamaAOpenAi() throws Exception {
        var bruno = ContaDeTeste.criar(mvc);
        long mensagem = enviar(TEXTO);

        job.run(new ProcessarMensagemRequest(mensagem, bruno.id()));

        assertThat(statusDa(mensagem)).isEqualTo("PROCESSANDO");
        verify(chat, never()).call(any(Prompt.class));
        verify(transcricao, never()).call(any(AudioTranscriptionPrompt.class));
        assertThat(rascunhosDa(mensagem)).isZero();
    }

    @Test
    void statusMudouDuranteAChamadaNaoGravaRascunho() throws Exception {
        long[] mensagem = new long[1];
        when(chat.call(any(Prompt.class))).thenAnswer(invocacao -> {
            jdbc.update("update mensagem set status = 'ERRO', erro = 'limpeza' where id = ?", mensagem[0]);
            return resposta();
        });
        mensagem[0] = enviar(TEXTO);

        job.run(new ProcessarMensagemRequest(mensagem[0], ana.id()));

        assertThat(statusDa(mensagem[0])).isEqualTo("ERRO");
        assertThat(erroDa(mensagem[0])).isEqualTo("limpeza");
        assertThat(rascunhosDa(mensagem[0])).isZero();
    }

    private void comFalhas(int falhas, Runnable acao) {
        var jobRunr = new Job(new JobDetails(new ProcessarMensagemRequest(1L, 1L)));
        for (int i = 0; i < falhas; i++) {
            jobRunr.failed("tentativa", new IllegalStateException("x"));
        }
        definirContexto(new ContextoDeTeste(jobRunr));
        try {
            acao.run();
        } finally {
            limparContexto();
        }
    }

    private static void definirContexto(JobContext contexto) {
        try {
            var metodo = ThreadLocalJobContext.class.getDeclaredMethod("setJobContext", JobContext.class);
            metodo.setAccessible(true);
            metodo.invoke(null, contexto);
        } catch (ReflectiveOperationException ex) {
            throw new IllegalStateException(ex);
        }
    }

    private static void limparContexto() {
        try {
            var metodo = ThreadLocalJobContext.class.getDeclaredMethod("clear");
            metodo.setAccessible(true);
            metodo.invoke(null);
        } catch (ReflectiveOperationException ex) {
            throw new IllegalStateException(ex);
        }
    }

    private static final class ContextoDeTeste extends JobContext {
        private ContextoDeTeste(Job job) {
            super(job);
        }
    }

    private void assertSemSegredo() {
        assertThat(logs()).doesNotContain("sk-abc123").doesNotContain(TEXTO).doesNotContain(RESPOSTA);
        assertThat(LOGS.list).allSatisfy(evento -> assertThat(evento.getThrowableProxy()).isNull());
    }

    private static String logs() {
        var texto = new StringBuilder();
        for (ILoggingEvent evento : LOGS.list) {
            texto.append(evento.getFormattedMessage()).append('\n');
        }
        return texto.toString();
    }

    private long enviar(String texto) throws Exception {
        String corpo = ana.navegador().postJson("/api/mensagens", json.writeValueAsString(Map.of("texto", texto)))
                .andExpect(status().isAccepted())
                .andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(corpo, "$.id")).longValue();
    }

    private long enviarAudio() throws Exception {
        String corpo = ana.navegador().enviarArquivo("/api/mensagens", Audios.webm(),
                        Map.of("mimeType", "audio/webm", "duracaoSegundos", "6"))
                .andExpect(status().isAccepted())
                .andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(corpo, "$.id")).longValue();
    }

    private String statusDa(long mensagem) throws Exception {
        return JsonPath.read(corpo(mensagem), "$.status");
    }

    private String erroDa(long mensagem) throws Exception {
        return JsonPath.read(corpo(mensagem), "$.erro");
    }

    private String corpo(long mensagem) throws Exception {
        return ana.navegador().get("/api/mensagens/" + mensagem)
                .andReturn().getResponse().getContentAsString();
    }

    private int rascunhosDa(long mensagem) {
        Integer total = jdbc.queryForObject("select count(*) from rascunho where mensagem_id = ?",
                Integer.class, mensagem);
        return total == null ? 0 : total;
    }

    private int anexosDa(long mensagem) {
        Integer total = jdbc.queryForObject("select count(*) from anexo where mensagem_id = ?",
                Integer.class, mensagem);
        return total == null ? 0 : total;
    }

    private ChatResponse resposta() throws Exception {
        var campos = new LinkedHashMap<String, Object>();
        campos.put("valor", new BigDecimal("42.90"));
        campos.put("descricao", RESPOSTA);
        campos.put("categoria", "Mercado");
        campos.put("formaPagamento", "PIX");
        campos.put("conta", null);
        campos.put("dataHora", null);
        campos.put("confianca", new BigDecimal("0.90"));
        return new ChatResponse(List.of(new Generation(new AssistantMessage(json.writeValueAsString(campos)))));
    }

    private static ErrorObject erro(String tipo, String codigo, String mensagem) {
        var construtor = ErrorObject.builder().message(mensagem).type(tipo)
                .code(codigo == null ? Optional.empty() : Optional.of(codigo))
                .param(Optional.empty());
        return construtor.build();
    }

    private static InternalServerException servidor(int status) {
        return InternalServerException.builder().statusCode(status)
                .headers(Headers.builder().build())
                .error(erro("server_error", null, "indisponivel")).build();
    }

    private static UnexpectedStatusCodeException inesperado(int status) {
        return UnexpectedStatusCodeException.builder().statusCode(status)
                .headers(Headers.builder().build())
                .error(erro("server_error", null, "inesperado")).build();
    }

    private static RateLimitException limite(String tipo, String codigo, String mensagem) {
        return RateLimitException.builder()
                .headers(Headers.builder().build())
                .error(erro(tipo, codigo, mensagem)).build();
    }
}
