package com.expensa.backend.orcamento;

import com.expensa.backend.comum.seguranca.UsuarioAutenticado;
import jakarta.validation.Valid;
import java.time.YearMonth;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Metas do mês ({@code ?mes=AAAA-MM}, obrigatório). */
@RestController
@RequestMapping("/api/orcamento")
@RequiredArgsConstructor
class OrcamentoController {

    private final OrcamentoService orcamentoService;

    @GetMapping
    OrcamentoDto buscar(@AuthenticationPrincipal UsuarioAutenticado usuario, @RequestParam YearMonth mes) {
        return orcamentoService.buscar(usuario.id(), mes);
    }

    @PutMapping
    OrcamentoDto salvar(@AuthenticationPrincipal UsuarioAutenticado usuario, @RequestParam YearMonth mes,
                        @Valid @RequestBody SalvarOrcamentoDto dados) {
        return orcamentoService.salvar(usuario.id(), mes, dados);
    }
}
