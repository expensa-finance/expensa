package com.expensa.backend.ingestao;

import com.expensa.backend.TestcontainersConfiguration;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationContext;
import org.springframework.context.annotation.Import;
import org.springframework.core.env.Environment;
import org.springframework.test.context.ActiveProfiles;

import static org.assertj.core.api.Assertions.assertThat;

/** O perfil worker limita a fila, aponta os modelos e não abre porta HTTP. */
@SpringBootTest(properties = "spring.ai.openai.api-key=sk-teste",
        webEnvironment = SpringBootTest.WebEnvironment.NONE)
@ActiveProfiles("worker")
@Import(TestcontainersConfiguration.class)
class LimitesDoWorkerTests {

    @Autowired
    Environment ambiente;

    @Autowired
    ApplicationContext contexto;

    @Test
    void filaEModelosNoPerfilWorker() {
        assertThat(ambiente.getProperty("jobrunr.background-job-server.worker-count")).isEqualTo("4");
        assertThat(ambiente.getProperty("spring.ai.openai.timeout")).isEqualTo("20s");
        assertThat(ambiente.getProperty("spring.ai.openai.max-retries")).isEqualTo("0");
        assertThat(ambiente.getProperty("spring.ai.openai.chat.model")).isEqualTo("gpt-6-luna");
        assertThat(ambiente.getProperty("spring.ai.openai.audio.transcription.model")).isEqualTo("gpt-transcribe");
        assertThat(contexto).isNotInstanceOf(org.springframework.web.context.WebApplicationContext.class);
        assertThat(contexto.getBeansOfType(com.expensa.backend.ingestao.processamento.ProcessadorDeMensagem.class)
                .values())
                .singleElement()
                .satisfies(bean -> assertThat(org.springframework.aop.support.AopUtils.getTargetClass(bean)
                        .getSimpleName()).isEqualTo("ProcessadorComIa"));
    }
}
