package com.expensa.backend.ingestao;

import com.expensa.backend.TestcontainersConfiguration;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.core.env.Environment;
import org.springframework.test.context.ActiveProfiles;

import static org.assertj.core.api.Assertions.assertThat;

/** O perfil worker limita a fila e aponta os modelos, sem o padrão do Spring AI. */
@SpringBootTest(properties = {
        "spring.ai.openai.api-key=sk-teste",
        "jobrunr.background-job-server.enabled=false"
})
@ActiveProfiles("worker")
@Import(TestcontainersConfiguration.class)
class LimitesDoWorkerTests {

    @Autowired
    Environment ambiente;

    @Test
    void filaEModelosNoPerfilWorker() {
        assertThat(ambiente.getProperty("jobrunr.background-job-server.worker-count")).isEqualTo("4");
        assertThat(ambiente.getProperty("spring.ai.openai.timeout")).isEqualTo("20s");
        assertThat(ambiente.getProperty("spring.ai.openai.max-retries")).isEqualTo("0");
        assertThat(ambiente.getProperty("spring.ai.openai.chat.model")).isEqualTo("gpt-6-luna");
        assertThat(ambiente.getProperty("spring.ai.openai.audio.transcription.model")).isEqualTo("gpt-transcribe");
    }
}
