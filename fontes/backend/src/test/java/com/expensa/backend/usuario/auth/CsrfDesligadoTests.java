package com.expensa.backend.usuario.auth;

import com.expensa.backend.TestcontainersConfiguration;
import com.expensa.backend.suporte.Navegador;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Com {@code expensa.seguranca.csrf-ativo=false} (só para testar à mão no ambiente
 * local), cadastro e login funcionam sem o header X-XSRF-TOKEN. Com o valor padrão,
 * o {@code AuthControllerTests} garante o 403.
 */
@SpringBootTest(properties = "expensa.seguranca.csrf-ativo=false")
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class CsrfDesligadoTests {

    @Autowired
    MockMvc mvc;

    @Test
    void semCsrfCadastroELoginNaoPedemOHeader() throws Exception {
        String email = "teste-" + UUID.randomUUID() + "@expensa.test";
        var navegador = new Navegador(mvc);

        navegador.postJsonSemCsrf("/api/auth/cadastro", """
                { "nome": "Sem CSRF", "email": "%s", "senha": "senha-forte-123" }
                """.formatted(email)).andExpect(status().isCreated());
        navegador.postJsonSemCsrf("/api/auth/login", """
                { "email": "%s", "senha": "senha-forte-123" }
                """.formatted(email)).andExpect(status().isOk());
        navegador.get("/api/me").andExpect(status().isOk());
    }
}
