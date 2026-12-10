package com.expensa.backend.comum.seguranca;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.time.Duration;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.context.SecurityContextHolderStrategy;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfTokenRepository;
import org.springframework.stereotype.Service;

/**
 * Abre a sessão depois de um login ou cadastro aceito. Como o login é um endpoint
 * próprio (JSON), e não o {@code formLogin} do Spring, os passos que o Spring faria
 * sozinho ficam aqui.
 */
@Service
@ConditionalOnWebApplication(type = ConditionalOnWebApplication.Type.SERVLET)
@RequiredArgsConstructor
public class SessaoService {

    /** Validade da sessão com "lembrar de mim". Sem ele, vale {@code spring.session.timeout}. */
    static final Duration DURACAO_LEMBRAR = Duration.ofDays(30);

    /** Atributo da requisição que pede o cookie persistente ({@link CookieDeSessaoSerializer}). */
    static final String ATRIBUTO_LEMBRAR = SessaoService.class.getName() + ".LEMBRAR";

    private final SecurityContextRepository repositorioDeContexto;
    private final CsrfTokenRepository repositorioDeCsrf;
    private final SecurityContextHolderStrategy estrategiaDeContexto = SecurityContextHolder.getContextHolderStrategy();

    public void abrir(UsuarioAutenticado usuario, boolean lembrar,
                      HttpServletRequest requisicao, HttpServletResponse resposta) {
        // Troca o id da sessão que já existia, para um id anterior ao login não
        // continuar valendo (session fixation).
        if (requisicao.getSession(false) != null) {
            requisicao.changeSessionId();
        }

        var autenticacao = UsernamePasswordAuthenticationToken.authenticated(usuario, null, usuario.autoridades());
        SecurityContext contexto = estrategiaDeContexto.createEmptyContext();
        contexto.setAuthentication(autenticacao);
        estrategiaDeContexto.setContext(contexto);
        repositorioDeContexto.saveContext(contexto, requisicao, resposta);

        if (lembrar) {
            requisicao.getSession().setMaxInactiveInterval((int) DURACAO_LEMBRAR.toSeconds());
            // Cookie com Max-Age (sobrevive ao fechar o navegador). Sem isso, o cookie
            // some quando o navegador fecha.
            requisicao.setAttribute(ATRIBUTO_LEMBRAR, true);
        }

        // Token CSRF novo a cada login, como o Spring faz no formLogin.
        repositorioDeCsrf.saveToken(repositorioDeCsrf.generateToken(requisicao), requisicao, resposta);
    }
}
