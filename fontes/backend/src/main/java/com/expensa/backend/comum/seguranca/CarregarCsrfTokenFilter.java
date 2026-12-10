package com.expensa.backend.comum.seguranca;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * O Spring só gera o token CSRF quando alguém o lê. Este filtro o lê em toda
 * requisição, para o cookie {@code XSRF-TOKEN} sair já na primeira resposta
 * ({@code GET /api/me}) e o front ter o valor antes do primeiro POST.
 */
class CarregarCsrfTokenFilter extends OncePerRequestFilter {

    @Override
    protected void doFilterInternal(HttpServletRequest requisicao, HttpServletResponse resposta, FilterChain cadeia)
            throws ServletException, IOException {
        if (requisicao.getAttribute(CsrfToken.class.getName()) instanceof CsrfToken token) {
            token.getToken();
        }
        cadeia.doFilter(requisicao, resposta);
    }
}
