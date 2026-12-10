package com.expensa.backend.usuario.auth;

import com.expensa.backend.TestcontainersConfiguration;
import com.expensa.backend.suporte.Navegador;
import com.expensa.backend.suporte.RelogioDeTeste;
import com.expensa.backend.usuario.UsuarioEntity;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Base64;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Cadastro, login, logout e {@code /api/me} de ponta a ponta: Spring Security,
 * Spring Session JDBC e o banco de verdade (Testcontainers). O {@link Navegador}
 * guarda os cookies e manda o token CSRF como o front.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import({TestcontainersConfiguration.class, AuthControllerTests.Relogio.class})
class AuthControllerTests {

    private static final String SENHA = "senha-forte-123";

    @TestConfiguration(proxyBeanMethods = false)
    static class Relogio {
        @Bean
        @Primary
        RelogioDeTeste relogioDeTeste() {
            return new RelogioDeTeste();
        }
    }

    @Autowired
    MockMvc mvc;

    @Autowired
    RelogioDeTeste relogio;

    @Autowired
    JdbcTemplate jdbc;

    Navegador navegador;

    @BeforeEach
    void abrirNavegador() {
        navegador = new Navegador(mvc);
    }

    // ── Primeira visita e CSRF ────────────────────────────────────────────

    @Test
    void semSessaoOMeResponde401ESoGravaOCookieCsrf() throws Exception {
        navegador.get("/api/me")
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value("Faça login para continuar."));

        assertThat(navegador.cookie("XSRF-TOKEN")).isNotBlank();
        // Visitante anônimo não ganha sessão no banco.
        assertThat(navegador.cookie("SESSION")).isNull();
    }

    @Test
    void postSemOHeaderCsrfResponde403() throws Exception {
        navegador.get("/api/me");
        navegador.postJsonSemCsrf("/api/auth/login", login(emailNovo(), SENHA, false))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.detail").value(startsWith("Sua sessão de segurança expirou")));
    }

    // ── Cadastro ──────────────────────────────────────────────────────────

    @Test
    void cadastroCriaAContaEJaEntraLogado() throws Exception {
        String email = emailNovo();
        navegador.get("/api/me");

        navegador.postJson("/api/auth/cadastro", cadastro("  Ana Souza ", email.toUpperCase(), SENHA))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.nome").value("Ana Souza"))
                .andExpect(jsonPath("$.email").value(email))
                .andExpect(jsonPath("$.role").value("USUARIO"))
                .andExpect(jsonPath("$.plano").value("FREE"));

        assertThat(navegador.cookie("SESSION")).isNotBlank();
        navegador.get("/api/me")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email));

        String hash = jdbc.queryForObject("select senha_hash from usuario where email = ?", String.class, email);
        assertThat(hash).startsWith("{bcrypt}").doesNotContain(SENHA);
    }

    @Test
    void cadastroComEmailJaUsadoEmOutraCaixaResponde409() throws Exception {
        String email = emailNovo();
        cadastrar(email);

        var outro = new Navegador(mvc);
        outro.get("/api/me");
        outro.postJson("/api/auth/cadastro", cadastro("Outra", email.toUpperCase(), SENHA))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.erros.email").value("E-mail já cadastrado."));
    }

    @Test
    void cadastroInvalidoApontaCadaCampo() throws Exception {
        navegador.get("/api/me");
        navegador.postJson("/api/auth/cadastro", cadastro(" ", "nao-e-email", "curta"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erros.nome").value("Informe seu nome."))
                .andExpect(jsonPath("$.erros.email").value("E-mail inválido."))
                .andExpect(jsonPath("$.erros.senha").value("A senha precisa ter de 8 a 72 caracteres."));
    }

    // ── Login ─────────────────────────────────────────────────────────────

    @Test
    void loginCertoAbreASessao() throws Exception {
        String email = emailNovo();
        cadastrar(email);

        navegador.get("/api/me");
        String csrfAntes = navegador.cookie("XSRF-TOKEN");
        navegador.postJson("/api/auth/login", login(email.toUpperCase(), SENHA, false))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email));

        navegador.get("/api/me").andExpect(status().isOk());
        // Token CSRF novo depois do login.
        assertThat(navegador.cookie("XSRF-TOKEN")).isNotBlank().isNotEqualTo(csrfAntes);
        // Sem "lembrar", o cookie de sessão morre ao fechar o navegador (sem Max-Age).
        assertThat(navegador.setCookie("SESSION")).doesNotContain("Max-Age");
    }

    @Test
    void lembrarDeMimDeixaOCookieDeSessaoPersistente() throws Exception {
        String email = emailNovo();
        cadastrar(email);

        navegador.get("/api/me");
        navegador.postJson("/api/auth/login", login(email, SENHA, true)).andExpect(status().isOk());

        assertThat(navegador.setCookie("SESSION")).contains("Max-Age=" + Duration.ofDays(30).toSeconds());
    }

    @Test
    void loginTrocaOIdDaSessao() throws Exception {
        String email = emailNovo();
        cadastrar(email);

        navegador.get("/api/me");
        navegador.postJson("/api/auth/login", login(email, SENHA, false)).andExpect(status().isOk());
        String primeira = navegador.cookie("SESSION");
        navegador.postJson("/api/auth/login", login(email, SENHA, false)).andExpect(status().isOk());

        assertThat(navegador.cookie("SESSION")).isNotEqualTo(primeira);
    }

    @Test
    void senhaErradaEEmailInexistenteTemAMesmaResposta() throws Exception {
        String email = emailNovo();
        cadastrar(email);
        navegador.get("/api/me");

        navegador.postJson("/api/auth/login", login(email, "senha-errada", false))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value(AuthService.CREDENCIAIS_INVALIDAS));
        navegador.postJson("/api/auth/login", login(emailNovo(), SENHA, false))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value(AuthService.CREDENCIAIS_INVALIDAS));

        navegador.get("/api/me").andExpect(status().isUnauthorized());
    }

    @Test
    void cincoErrosBloqueiamAContaPor15Minutos() throws Exception {
        String email = emailNovo();
        cadastrar(email);
        navegador.get("/api/me");

        for (int i = 0; i < UsuarioEntity.MAXIMO_DE_TENTATIVAS; i++) {
            navegador.postJson("/api/auth/login", login(email, "senha-errada", false))
                    .andExpect(status().isUnauthorized());
        }

        // Nem a senha certa entra durante o bloqueio.
        navegador.postJson("/api/auth/login", login(email, SENHA, false))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value(AuthService.mensagemDeBloqueio(15)));

        relogio.adiantar(UsuarioEntity.TEMPO_DE_BLOQUEIO.plusSeconds(1));
        navegador.postJson("/api/auth/login", login(email, SENHA, false))
                .andExpect(status().isOk());

        Integer tentativas = jdbc.queryForObject(
                "select tentativas_falhas from usuario where email = ?", Integer.class, email);
        assertThat(tentativas).isZero();
    }

    @Test
    void contaSuspensaNaoEntraNemContinuaLogada() throws Exception {
        String email = emailNovo();
        cadastrar(email);
        navegador.get("/api/me");
        navegador.postJson("/api/auth/login", login(email, SENHA, false)).andExpect(status().isOk());

        jdbc.update("update usuario set status = 'SUSPENSO' where email = ?", email);

        // A sessão aberta antes da suspensão deixa de valer no /me.
        navegador.get("/api/me").andExpect(status().isUnauthorized());

        var outro = new Navegador(mvc);
        outro.get("/api/me");
        outro.postJson("/api/auth/login", login(email, SENHA, false))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.detail").value(AuthService.CONTA_SUSPENSA));
    }

    // ── Logout ────────────────────────────────────────────────────────────

    @Test
    void logoutEncerraASessao() throws Exception {
        String email = emailNovo();
        cadastrar(email);
        navegador.get("/api/me");
        navegador.postJson("/api/auth/login", login(email, SENHA, false)).andExpect(status().isOk());
        String sessao = navegador.cookie("SESSION");

        navegador.postJson("/api/auth/logout", "{}").andExpect(status().isNoContent());

        assertThat(navegador.cookie("SESSION")).isNull();
        navegador.get("/api/me").andExpect(status().isUnauthorized());

        // A sessão foi apagada do banco: o cookie antigo não serve mais.
        String idDaSessao = new String(Base64.getDecoder().decode(sessao), StandardCharsets.UTF_8);
        Integer sessoes = jdbc.queryForObject(
                "select count(*) from spring_session where session_id = ?", Integer.class, idDaSessao);
        assertThat(sessoes).isZero();
    }

    @Test
    void depoisDoLogoutOProximoLoginFuncionaSemRecarregar() throws Exception {
        String email = emailNovo();
        cadastrar(email);
        navegador.get("/api/me");
        navegador.postJson("/api/auth/login", login(email, SENHA, false)).andExpect(status().isOk());
        navegador.postJson("/api/auth/logout", "{}").andExpect(status().isNoContent());

        // O front não recarrega: sem GET no meio, o token vem do próprio logout.
        assertThat(navegador.cookie("XSRF-TOKEN")).isNotBlank();
        navegador.postJson("/api/auth/login", login(email, SENHA, false)).andExpect(status().isOk());
    }

    // ── Apoio ─────────────────────────────────────────────────────────────

    private void cadastrar(String email) throws Exception {
        var visitante = new Navegador(mvc);
        visitante.get("/api/me");
        visitante.postJson("/api/auth/cadastro", cadastro("Pessoa de Teste", email, SENHA))
                .andExpect(status().isCreated());
    }

    private static String emailNovo() {
        return "teste-" + UUID.randomUUID() + "@expensa.test";
    }

    private static String cadastro(String nome, String email, String senha) {
        return """
                { "nome": "%s", "email": "%s", "senha": "%s" }
                """.formatted(nome, email, senha);
    }

    private static String login(String email, String senha, boolean lembrar) {
        return """
                { "email": "%s", "senha": "%s", "lembrar": %s }
                """.formatted(email, senha, lembrar);
    }
}
