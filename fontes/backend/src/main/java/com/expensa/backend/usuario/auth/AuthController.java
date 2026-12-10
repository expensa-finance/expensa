package com.expensa.backend.usuario.auth;

import com.expensa.backend.comum.seguranca.SessaoService;
import com.expensa.backend.comum.seguranca.UsuarioAutenticado;
import com.expensa.backend.usuario.UsuarioDto;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * Cadastro e login (as duas rotas liberadas sem sessão). Os dois abrem a sessão e
 * devolvem o usuário, que o front grava como "logado". O logout
 * ({@code POST /api/auth/logout}) é do Spring Security ({@code SegurancaConfig}).
 */
@RestController
@RequestMapping("/api/auth")
@ConditionalOnWebApplication(type = ConditionalOnWebApplication.Type.SERVLET)
@RequiredArgsConstructor
class AuthController {

    private final AuthService authService;
    private final SessaoService sessaoService;

    @PostMapping("/cadastro")
    @ResponseStatus(HttpStatus.CREATED)
    UsuarioDto cadastrar(@Valid @RequestBody CadastroDto dados,
                         HttpServletRequest requisicao, HttpServletResponse resposta) {
        UsuarioDto usuario = authService.cadastrar(dados);
        sessaoService.abrir(autenticado(usuario), false, requisicao, resposta);
        return usuario;
    }

    @PostMapping("/login")
    UsuarioDto entrar(@Valid @RequestBody LoginDto dados,
                      HttpServletRequest requisicao, HttpServletResponse resposta) {
        UsuarioDto usuario = authService.autenticar(dados.email(), dados.senha());
        sessaoService.abrir(autenticado(usuario), dados.querLembrar(), requisicao, resposta);
        return usuario;
    }

    private static UsuarioAutenticado autenticado(UsuarioDto usuario) {
        return new UsuarioAutenticado(usuario.id(), usuario.email(), usuario.role());
    }
}
