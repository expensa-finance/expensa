package com.expensa.backend.categoria;

import com.expensa.backend.TestcontainersConfiguration;
import com.expensa.backend.suporte.ContaDeTeste;
import com.expensa.backend.suporte.Navegador;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.hasItem;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class CategoriaControllerTests {

    @Autowired
    MockMvc mvc;

    @Autowired
    CategoriaRepository categorias;

    @Test
    void listaAsPadraoEAsDoUsuarioMasNuncaAsDeOutraPessoa() throws Exception {
        var ana = ContaDeTeste.criar(mvc);
        var bruno = ContaDeTeste.criar(mvc);
        categorias.save(new CategoriaEntity(ana.id(), "Pets"));
        categorias.save(new CategoriaEntity(bruno.id(), "Academia"));

        ana.navegador().get("/api/categorias")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(7)))
                .andExpect(jsonPath("$[*].nome", contains(
                        "Alimentação", "Mercado", "Transporte", "Casa", "Saúde", "Outros", "Pets")))
                .andExpect(jsonPath("$[0].padrao").value(true))
                .andExpect(jsonPath("$[6].padrao").value(false))
                .andExpect(jsonPath("$[*].nome", not(hasItem("Academia"))));
    }

    @Test
    void semSessaoResponde401() throws Exception {
        new Navegador(mvc).get("/api/categorias").andExpect(status().isUnauthorized());
    }
}
