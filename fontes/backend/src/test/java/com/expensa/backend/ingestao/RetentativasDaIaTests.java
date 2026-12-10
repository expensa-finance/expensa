package com.expensa.backend.ingestao;

import com.expensa.backend.TestcontainersConfiguration;
import com.expensa.backend.suporte.Audios;
import com.expensa.backend.suporte.ContaDeTeste;
import com.jayway.jsonpath.JsonPath;
import com.openai.core.http.Headers;
import com.openai.errors.RateLimitException;
import com.openai.models.ErrorObject;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.ai.audio.transcription.AudioTranscriptionPrompt;
import org.springframework.ai.audio.transcription.TranscriptionModel;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.chat.prompt.Prompt;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Três 429 de limite de taxa, pela fila de verdade: o job termina SUCCEEDED e a
 * mensagem fica em ERRO. O SDK não repete a chamada (no máximo 3, não 9).
 */
@SpringBootTest(properties = "spring.ai.openai.api-key=sk-teste")
@ActiveProfiles("ia")
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class RetentativasDaIaTests {

    @Autowired
    MockMvc mvc;

    @Autowired
    JdbcTemplate jdbc;

    @MockitoBean
    ChatModel chat;

    @MockitoBean
    TranscriptionModel transcricao;

    @Test
    void tresLimitesDeTaxaEncerramOJobSemTentarDeNovoNoSdk() throws Exception {
        when(transcricao.call(any(AudioTranscriptionPrompt.class))).thenThrow(RateLimitException.builder()
                .headers(Headers.builder().build())
                .error(ErrorObject.builder()
                        .message("Gastei quarenta e dois no mercado")
                        .type("rate_limit_error")
                        .code(Optional.of("rate_limit_exceeded"))
                        .param(Optional.empty())
                        .build())
                .build());

        var ana = ContaDeTeste.criar(mvc);
        String corpo = ana.navegador().enviarArquivo("/api/mensagens", Audios.mp4(),
                        Map.of("mimeType", "audio/mp4", "duracaoSegundos", "6"))
                .andExpect(status().isAccepted())
                .andReturn().getResponse().getContentAsString();
        long mensagem = ((Number) JsonPath.read(corpo, "$.id")).longValue();

        String estado = "PROCESSANDO";
        Instant limite = Instant.now().plus(Duration.ofSeconds(50));
        while ("PROCESSANDO".equals(estado) && Instant.now().isBefore(limite)) {
            Thread.sleep(500);
            estado = JsonPath.read(ana.navegador().get("/api/mensagens/" + mensagem)
                    .andReturn().getResponse().getContentAsString(), "$.status");
        }

        assertThat(estado).isEqualTo("ERRO");
        assertThat((String) JsonPath.read(ana.navegador().get("/api/mensagens/" + mensagem)
                .andReturn().getResponse().getContentAsString(), "$.erro"))
                .isEqualTo("Não consegui processar agora. Tente de novo em instantes.");
        verify(transcricao, times(3)).call(any(AudioTranscriptionPrompt.class));
        verify(chat, never()).call(any(Prompt.class));
        Integer anexos = jdbc.queryForObject("select count(*) from anexo where mensagem_id = ?",
                Integer.class, mensagem);
        assertThat(anexos).isZero();
        String job = jdbc.queryForObject(
                "select state from jobrunr_jobs where jobasjson like ?",
                String.class, "%\"mensagemId\":" + mensagem + "%");
        assertThat(job).isEqualTo("SUCCEEDED");
    }
}
