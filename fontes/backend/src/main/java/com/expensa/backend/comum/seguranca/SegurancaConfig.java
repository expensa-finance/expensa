package com.expensa.backend.comum.seguranca;

import com.expensa.backend.comum.erro.excecoes.AcessoNegadoException;
import com.expensa.backend.comum.erro.excecoes.NaoAutenticadoException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.security.web.authentication.logout.HttpStatusReturningLogoutSuccessHandler;
import org.springframework.security.web.authentication.logout.LogoutSuccessHandler;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfException;
import org.springframework.security.web.csrf.CsrfFilter;
import org.springframework.security.web.csrf.CsrfTokenRepository;
import org.springframework.session.web.http.CookieSerializer;
import org.springframework.web.servlet.HandlerExceptionResolver;

/**
 * Autenticação por sessão com cookie (Spring Session JDBC), CSRF para SPA e
 * respostas de erro em ProblemDetail. Ver ARCHITECTURE.md, seção 4, e a skill
 * {@code seguranca-auth-sessao}.
 *
 * <p>O login e o cadastro são endpoints próprios ({@code AuthController}), que
 * abrem a sessão pelo {@link SessaoService}. O logout é o do Spring.
 */
@Slf4j
@Configuration(proxyBeanMethods = false)
@EnableMethodSecurity
class SegurancaConfig {

    static final String CSRF_INVALIDO = "Sua sessão de segurança expirou. Recarregue a página e tente de novo.";

    @Bean
    SecurityFilterChain cadeiaDaApi(
            HttpSecurity http,
            SecurityContextRepository repositorioDeContexto,
            CsrfTokenRepository repositorioDeCsrf,
            @Qualifier("handlerExceptionResolver") HandlerExceptionResolver tratadorDeErros,
            @Value("${expensa.seguranca.csrf-ativo:true}") boolean csrfAtivo) throws Exception {
        if (csrfAtivo) {
            // Cookie XSRF-TOKEN legível pelo JS e valor cru no header X-XSRF-TOKEN,
            // como o axios do front envia (src/utils/api.ts).
            http
                    .csrf(csrf -> csrf.spa().csrfTokenRepository(repositorioDeCsrf))
                    .addFilterAfter(new CarregarCsrfTokenFilter(), CsrfFilter.class);
        } else {
            // Só para testar a API à mão (Postman, curl) no ambiente local.
            log.warn("CSRF DESLIGADO (expensa.seguranca.csrf-ativo=false). Nunca use assim fora da sua máquina.");
            http.csrf(AbstractHttpConfigurer::disable);
        }
        http
                .authorizeHttpRequests(rotas -> rotas
                        .requestMatchers(HttpMethod.POST, "/api/auth/login", "/api/auth/cadastro").permitAll()
                        // Para onde o servlet manda erros fora do Spring MVC.
                        .requestMatchers("/error").permitAll()
                        .anyRequest().authenticated())
                .securityContext(contexto -> contexto.securityContextRepository(repositorioDeContexto))
                // Sem isto, cada 401 guardaria a requisição numa sessão nova (para
                // redirecionar depois do login), criando sessões para anônimos.
                .requestCache(AbstractHttpConfigurer::disable)
                .formLogin(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .logout(logout -> logout
                        .logoutUrl("/api/auth/logout")
                        .logoutSuccessHandler(sairComNovoCsrf(repositorioDeCsrf)))
                .exceptionHandling(erros -> erros
                        .authenticationEntryPoint(semSessao(tratadorDeErros))
                        .accessDeniedHandler(acessoNegado(tratadorDeErros)));
        return http.build();
    }

    /**
     * 204 depois do logout, já com um cookie {@code XSRF-TOKEN} novo. O Spring apaga o
     * cookie ao sair ({@code CsrfLogoutHandler}) e o front vai para o login sem recarregar
     * a página: sem isto, o próximo {@code POST /api/auth/login} sairia sem token e
     * levaria 403 ({@link #CSRF_INVALIDO}).
     */
    private static LogoutSuccessHandler sairComNovoCsrf(CsrfTokenRepository repositorioDeCsrf) {
        var noContent = new HttpStatusReturningLogoutSuccessHandler(HttpStatus.NO_CONTENT);
        return (requisicao, resposta, autenticacao) -> {
            repositorioDeCsrf.saveToken(repositorioDeCsrf.generateToken(requisicao), requisicao, resposta);
            noContent.onLogoutSuccess(requisicao, resposta, autenticacao);
        };
    }

    /** 401 em ProblemDetail, pelos mesmos handlers dos controllers. Sem redirect. */
    private static AuthenticationEntryPoint semSessao(HandlerExceptionResolver tratadorDeErros) {
        return (requisicao, resposta, ex) ->
                tratadorDeErros.resolveException(requisicao, resposta, null, new NaoAutenticadoException());
    }

    /** 403 em ProblemDetail. CSRF ausente ou inválido também cai aqui. */
    private static AccessDeniedHandler acessoNegado(HandlerExceptionResolver tratadorDeErros) {
        return (requisicao, resposta, ex) -> {
            var excecao = ex instanceof CsrfException
                    ? new AcessoNegadoException(CSRF_INVALIDO)
                    : new AcessoNegadoException();
            tratadorDeErros.resolveException(requisicao, resposta, null, excecao);
        };
    }

    @Bean
    SecurityContextRepository repositorioDeContexto() {
        return new HttpSessionSecurityContextRepository();
    }

    /** O mesmo que o {@code csrf.spa()} usa; o {@link SessaoService} o usa para trocar o token no login. */
    @Bean
    CsrfTokenRepository repositorioDeCsrf() {
        return CookieCsrfTokenRepository.withHttpOnlyFalse();
    }

    /** bcrypt, com prefixo {@code {bcrypt}} no hash para dar para trocar de algoritmo depois. */
    @Bean
    PasswordEncoder codificadorDeSenha() {
        return PasswordEncoderFactories.createDelegatingPasswordEncoder();
    }

    /**
     * Cookie {@code SESSION}: HttpOnly, SameSite=Lax e Secure em produção. Com
     * "lembrar de mim", ganha Max-Age de 30 dias ({@link CookieDeSessaoSerializer}).
     */
    @Bean
    CookieSerializer cookieDeSessao(@Value("${expensa.seguranca.cookie-seguro}") boolean seguro) {
        var cookie = new CookieDeSessaoSerializer();
        cookie.setCookieName("SESSION");
        cookie.setCookiePath("/");
        cookie.setUseHttpOnlyCookie(true);
        cookie.setSameSite("Lax");
        cookie.setUseSecureCookie(seguro);
        return cookie;
    }
}
