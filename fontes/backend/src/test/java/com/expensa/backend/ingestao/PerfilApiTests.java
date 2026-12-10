package com.expensa.backend.ingestao;

import com.expensa.backend.TestcontainersConfiguration;
import com.expensa.backend.suporte.ContaDeTeste;
import com.jayway.jsonpath.JsonPath;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.ai.audio.transcription.TranscriptionModel;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.decision.DecisionModel;
import org.springframework.ai.embedding.EmbeddingModel;
import org.springframework.ai.image.ImageModel;
import org.springframework.ai.moderation.ModerationModel;
import org.springframework.ai.openai.OpenAiDecisionModel;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.ApplicationContext;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.json.JsonMapper;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** A API sobe sem chave, não cria modelo e deixa o job enfileirado. */
@SpringBootTest
@ActiveProfiles("api")
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class PerfilApiTests {

    @Autowired
    MockMvc mvc;

    @Autowired
    JsonMapper json;

    @Autowired
    JdbcTemplate jdbc;

    @Autowired
    ApplicationContext contexto;

    @Test
    void sobeSemModeloEEnfileira() throws Exception {
        assertThat(contexto.getBeansOfType(ChatModel.class)).isEmpty();
        assertThat(contexto.getBeansOfType(TranscriptionModel.class)).isEmpty();
        assertThat(contexto.getBeansOfType(EmbeddingModel.class)).isEmpty();
        assertThat(contexto.getBeansOfType(ImageModel.class)).isEmpty();
        assertThat(contexto.getBeansOfType(ModerationModel.class)).isEmpty();
        assertThat(contexto.getBeansOfType(DecisionModel.class)).isEmpty();
        assertThat(contexto.getBeansOfType(OpenAiDecisionModel.class)).isEmpty();

        var ana = ContaDeTeste.criar(mvc);
        String corpo = ana.navegador().postJson("/api/mensagens",
                        json.writeValueAsString(Map.of("texto", "almoço 32 reais")))
                .andExpect(status().isAccepted())
                .andReturn().getResponse().getContentAsString();
        long mensagem = ((Number) JsonPath.read(corpo, "$.id")).longValue();

        String job = jdbc.queryForObject(
                "select state from jobrunr_jobs where jobasjson like ?",
                String.class, "%\"mensagemId\":" + mensagem + "%");
        assertThat(job).isEqualTo("ENQUEUED");
        assertThat((String) JsonPath.read(ana.navegador().get("/api/mensagens/" + mensagem)
                .andReturn().getResponse().getContentAsString(), "$.status")).isEqualTo("PROCESSANDO");
    }
}
