package com.expensa.backend.ingestao;

import com.expensa.backend.TestcontainersConfiguration;
import com.expensa.backend.suporte.ContaDeTeste;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Regressão: o {@code POST /api/mensagens} segurava a conexão da transação e pedia
 * outra ao mesmo pool para pôr o job na fila. Com tantos envios simultâneos quanto
 * conexões no pool, todos esperavam uma segunda conexão que nunca vinha, e a API
 * inteira parava até o timeout do Hikari.
 *
 * <p>Aqui o pool tem 2 conexões (o mínimo para o JobRunr subir) e 6 pessoas enviam
 * ao mesmo tempo. Se um envio precisar de duas conexões de uma vez, eles travam e
 * respondem 500 depois do timeout de 2 s.
 */
@SpringBootTest(properties = {
        "spring.datasource.hikari.maximum-pool-size=2",
        "spring.datasource.hikari.connection-timeout=2000",
        // Sem o servidor da fila, que também disputaria as conexões.
        "jobrunr.background-job-server.enabled=false",
})
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class EnvioSemEsgotarConexoesTests {

    private static final int PESSOAS = 6;

    @Autowired
    MockMvc mvc;

    @Test
    void enviosSimultaneosNaoTravamOPool() throws Exception {
        // Uma conta por envio: o Navegador guarda cookies e não é para uso concorrente.
        List<ContaDeTeste> contas = new ArrayList<>();
        for (int i = 0; i < PESSOAS; i++) {
            contas.add(ContaDeTeste.criar(mvc));
        }

        var largada = new CountDownLatch(1);
        List<Future<Integer>> respostas = new ArrayList<>();
        try (var threads = Executors.newFixedThreadPool(PESSOAS)) {
            for (ContaDeTeste conta : contas) {
                respostas.add(threads.submit(() -> {
                    largada.await();
                    return conta.navegador().postJson("/api/mensagens", "{\"texto\": \"café 5 reais\"}")
                            .andReturn().getResponse().getStatus();
                }));
            }
            largada.countDown();

            for (Future<Integer> resposta : respostas) {
                assertThat(resposta.get(30, TimeUnit.SECONDS)).isEqualTo(202);
            }
        }
    }
}
