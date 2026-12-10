package com.expensa.backend.comum.seguranca;

import org.springframework.session.web.http.DefaultCookieSerializer;

/**
 * Cookie {@code SESSION}. Com "lembrar de mim" ({@link SessaoService}), grava o
 * cookie com {@code Max-Age} igual à validade da sessão. O "remember me" do Spring
 * Session usaria um {@code Max-Age} de ~68 anos, além do que a sessão vale no banco.
 */
class CookieDeSessaoSerializer extends DefaultCookieSerializer {

    @Override
    public void writeCookieValue(CookieValue cookie) {
        boolean gravando = cookie.getCookieValue() != null && !cookie.getCookieValue().isEmpty();
        if (gravando && Boolean.TRUE.equals(cookie.getRequest().getAttribute(SessaoService.ATRIBUTO_LEMBRAR))) {
            cookie.setCookieMaxAge((int) SessaoService.DURACAO_LEMBRAR.toSeconds());
        }
        super.writeCookieValue(cookie);
    }
}
