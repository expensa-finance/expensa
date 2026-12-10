package com.expensa.backend.ingestao;

import com.expensa.backend.TestcontainersConfiguration;
import com.expensa.backend.ingestao.processamento.ProcessarMensagemJob;
import com.expensa.backend.ingestao.processamento.ProcessarMensagemRequest;
import com.expensa.backend.suporte.ContaDeTeste;
import com.jayway.jsonpath.JsonPath;
import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.ai.audio.transcription.TranscriptionModel;
import org.springframework.ai.chat.messages.AssistantMessage;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.chat.model.ChatResponse;
import org.springframework.ai.chat.model.Generation;
import org.springframework.ai.chat.prompt.Prompt;
import org.springframework.ai.openai.OpenAiChatOptions;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.json.JsonMapper;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** {@code IA_MODELO_CHAT} troca o modelo que a chamada manda. */
@SpringBootTest(properties = {
        "jobrunr.background-job-server.enabled=false",
        "spring.ai.openai.api-key=sk-teste",
        "IA_MODELO_CHAT=outro"
})
@ActiveProfiles("ia")
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class ModeloConfiguradoTests {

    @Autowired
    MockMvc mvc;

    @Autowired
    ProcessarMensagemJob job;

    @Autowired
    JsonMapper json;

    @MockitoBean
    ChatModel chat;

    @MockitoBean
    TranscriptionModel transcricao;

    @Test
    void variavelTrocaOModeloDoChat() throws Exception {
        when(chat.call(any(Prompt.class))).thenReturn(resposta());
        var ana = ContaDeTeste.criar(mvc);
        String corpo = ana.navegador().postJson("/api/mensagens",
                        json.writeValueAsString(Map.of("texto", "café 8 reais")))
                .andExpect(status().isAccepted())
                .andReturn().getResponse().getContentAsString();
        long mensagem = ((Number) JsonPath.read(corpo, "$.id")).longValue();

        job.run(new ProcessarMensagemRequest(mensagem, ana.id()));

        var pedido = org.mockito.ArgumentCaptor.forClass(Prompt.class);
        verify(chat).call(pedido.capture());
        assertThat(((OpenAiChatOptions) pedido.getValue().getOptions()).getModel()).isEqualTo("outro");
    }

    private ChatResponse resposta() throws Exception {
        var campos = new LinkedHashMap<String, Object>();
        campos.put("valor", new BigDecimal("8.00"));
        campos.put("descricao", "Café");
        campos.put("categoria", "Alimentação");
        campos.put("formaPagamento", "PIX");
        campos.put("conta", null);
        campos.put("dataHora", null);
        campos.put("confianca", new BigDecimal("0.80"));
        return new ChatResponse(List.of(new Generation(new AssistantMessage(json.writeValueAsString(campos)))));
    }
}
