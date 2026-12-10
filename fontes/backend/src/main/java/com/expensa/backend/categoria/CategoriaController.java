package com.expensa.backend.categoria;

import com.expensa.backend.comum.seguranca.UsuarioAutenticado;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/categorias")
@RequiredArgsConstructor
class CategoriaController {

    private final CategoriaService categoriaService;

    /** As padrão e as do usuário logado. */
    @GetMapping
    List<CategoriaDto> listar(@AuthenticationPrincipal UsuarioAutenticado usuario) {
        return categoriaService.listar(usuario.id());
    }
}
