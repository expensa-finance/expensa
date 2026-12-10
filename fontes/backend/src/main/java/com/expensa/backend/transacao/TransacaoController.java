package com.expensa.backend.transacao;

import com.expensa.backend.comum.seguranca.UsuarioAutenticado;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.time.YearMonth;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/transacoes")
@RequiredArgsConstructor
class TransacaoController {

    private final TransacaoService transacaoService;

    /** {@code GET /api/transacoes?mes=AAAA-MM&categoriaId=&busca=}. Sem {@code mes}, o mês atual. */
    @GetMapping
    List<TransacaoDto> listar(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @RequestParam(required = false) YearMonth mes,
            @RequestParam(required = false) @Positive Long categoriaId,
            @RequestParam(required = false) @Size(max = 100, message = "Busca longa demais.") String busca) {
        return transacaoService.listar(usuario.id(), mes, categoriaId, busca);
    }

    @GetMapping("/{id}")
    TransacaoDto buscar(@AuthenticationPrincipal UsuarioAutenticado usuario, @PathVariable @Positive Long id) {
        return transacaoService.buscar(usuario.id(), id);
    }
}
