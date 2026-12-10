package com.expensa.backend.ingestao;

import com.expensa.backend.BackendApplication;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.boot.SpringApplication;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.utility.DockerImageName;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.junit.jupiter.api.Assumptions.assumeTrue;

/** Perfil ia sem chave, ou com chave em branco, não sobe. */
class ChaveDaOpenAiTests {

    private static PostgreSQLContainer postgres;

    @BeforeAll
    static void banco() {
        postgres = new PostgreSQLContainer(DockerImageName.parse("postgres:16-alpine"));
        postgres.start();
    }

    @AfterAll
    static void derruba() {
        if (postgres != null) {
            postgres.close();
        }
    }

    @Test
    void workerComChaveEmBrancoNaoSobe() {
        assertThatThrownBy(() -> subir("worker", "--spring.ai.openai.api-key=   "))
                .satisfies(erro -> assertThat(texto(erro)).contains("OPENAI_API_KEY"));
    }

    @Test
    void iaComChaveEmBrancoNaoSobe() {
        assertThatThrownBy(() -> subir("ia", "--spring.ai.openai.api-key="))
                .satisfies(erro -> assertThat(texto(erro)).contains("OPENAI_API_KEY"));
    }

    @Test
    void workerSemAVariavelNaoSobe() {
        String chave = System.getenv("OPENAI_API_KEY");
        assumeTrue(chave == null || chave.isBlank());
        assertThatThrownBy(() -> subir("worker"))
                .satisfies(erro -> assertThat(texto(erro)).contains("OPENAI_API_KEY"));
    }

    private static void subir(String perfil, String... extras) {
        var app = new SpringApplication(BackendApplication.class);
        app.setAdditionalProfiles(perfil);
        var args = new java.util.ArrayList<String>();
        args.add("--spring.datasource.url=" + postgres.getJdbcUrl());
        args.add("--spring.datasource.username=" + postgres.getUsername());
        args.add("--spring.datasource.password=" + postgres.getPassword());
        args.addAll(java.util.List.of(extras));
        app.run(args.toArray(String[]::new));
    }

    private static String texto(Throwable erro) {
        var texto = new StringBuilder();
        Throwable atual = erro;
        for (int i = 0; atual != null && i < 12; i++) {
            texto.append(atual.getMessage()).append('\n');
            atual = atual.getCause();
        }
        return texto.toString();
    }
}
