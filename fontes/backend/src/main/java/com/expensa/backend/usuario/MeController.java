package com.expensa.backend.usuario;

import com.expensa.backend.comum.seguranca.UsuarioAutenticado;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Quem está logado. Sem sessão, o Spring Security responde 401 antes de chegar
 * aqui. É também a primeira chamada do front, que já recebe o cookie XSRF-TOKEN.
 */
@RestController
@RequiredArgsConstructor
class MeController {

    private final UsuarioService usuarioService;

    @GetMapping("/api/me")
    UsuarioDto me(@AuthenticationPrincipal UsuarioAutenticado usuario) {
        return usuarioService.buscarLogado(usuario.id());
    }
}
