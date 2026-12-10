package com.expensa.backend.ingestao.rascunhos;

import com.expensa.backend.comum.seguranca.UsuarioAutenticado;
import com.expensa.backend.transacao.TransacaoDto;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Confirmar ou descartar o rascunho (o id é o de {@code mensagem.rascunho.id}). */
@RestController
@RequestMapping("/api/rascunhos")
@RequiredArgsConstructor
class RascunhoController {

    private final RascunhoService rascunhoService;

    @PostMapping("/{id}/confirmar")
    @ResponseStatus(HttpStatus.CREATED)
    TransacaoDto confirmar(@AuthenticationPrincipal UsuarioAutenticado usuario, @PathVariable @Positive Long id,
                           @Valid @RequestBody ConfirmarRascunhoDto dados) {
        return rascunhoService.confirmar(usuario.id(), id, dados);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void descartar(@AuthenticationPrincipal UsuarioAutenticado usuario, @PathVariable @Positive Long id) {
        rascunhoService.descartar(usuario.id(), id);
    }
}
