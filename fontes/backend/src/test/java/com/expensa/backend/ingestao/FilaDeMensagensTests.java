package com.expensa.backend.ingestao;

import com.expensa.backend.TestcontainersConfiguration;
import com.expensa.backend.ingestao.processamento.ProcessadorDeMensagem;
import com.expensa.backend.suporte.Audios;
import com.expensa.backend.suporte.ContaDeTeste;
import com.jayway.jsonpath.JsonPath;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.aop.support.AopUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * O caminho de verdade: o áudio entra pela API, o JobRunr pega o job na fila (no
 * Postgres) e o rascunho aparece no polling, como o front faz.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class FilaDeMensagensTests {

    @Autowired
    MockMvc mvc;

    @Autowired
    ProcessadorDeMensagem processador;

    @Test
    void semPerfilUsaOProcessadorFalso() {
        assertThat(AopUtils.getTargetClass(processador).getSimpleName()).isEqualTo("ProcessadorFalso");
    }

    @Test
    void audioEnviadoViraRascunhoPelaFila() throws Exception {
        var ana = ContaDeTeste.criar(mvc);
        String corpo = ana.navegador().enviarArquivo("/api/mensagens", Audios.webm(),
                        Map.of("mimeType", "audio/webm", "duracaoSegundos", "6"))
                .andExpect(status().isAccepted())
                .andReturn().getResponse().getContentAsString();
        Number mensagem = JsonPath.read(corpo, "$.id");

        // O JobRunr consulta a fila a cada 5 s: espera até 30 s.
        String status = "PROCESSANDO";
        Instant limite = Instant.now().plus(Duration.ofSeconds(30));
        while ("PROCESSANDO".equals(status) && Instant.now().isBefore(limite)) {
            Thread.sleep(500);
            String atual = ana.navegador().get("/api/mensagens/" + mensagem)
                    .andReturn().getResponse().getContentAsString();
            status = JsonPath.read(atual, "$.status");
        }

        assertThat(status).isEqualTo("RASCUNHO");
    }
}
