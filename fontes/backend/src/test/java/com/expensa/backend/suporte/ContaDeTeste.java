package com.expensa.backend.suporte;

import com.jayway.jsonpath.JsonPath;
import java.util.UUID;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Um usuário novo, já logado: o {@link Navegador} dele e o id. Cada teste cria as
 * próprias contas, então os dados de um teste não aparecem no outro.
 */
public record ContaDeTeste(Navegador navegador, Long id, String email) {

    public static final String SENHA = "senha-forte-123";

    public static ContaDeTeste criar(MockMvc mvc) throws Exception {
        String email = "teste-" + UUID.randomUUID() + "@expensa.test";
        var navegador = new Navegador(mvc);
        navegador.get("/api/me");
        String corpo = navegador.postJson("/api/auth/cadastro", """
                        { "nome": "Pessoa de Teste", "email": "%s", "senha": "%s" }
                        """.formatted(email, SENHA))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        Number id = JsonPath.read(corpo, "$.id");
        return new ContaDeTeste(navegador, id.longValue(), email);
    }
}
