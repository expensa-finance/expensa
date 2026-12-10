package com.expensa.backend.ingestao.mensagens;

import com.expensa.backend.comum.seguranca.UsuarioAutenticado;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/**
 * Registro por voz ou texto: {@code POST} responde 202 com a mensagem em
 * {@code PROCESSANDO}, e o front consulta o {@code GET} até virar {@code RASCUNHO}
 * ou {@code ERRO}.
 */
@RestController
@RequestMapping("/api/mensagens")
@RequiredArgsConstructor
class MensagemController {

    private final MensagemService mensagemService;

    /**
     * Multipart com {@code audio} (o arquivo), {@code mimeType} (ignorado: o tipo é
     * detectado pelo conteúdo) e {@code duracaoSegundos} (informativa).
     */
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.ACCEPTED)
    MensagemDto enviarAudio(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @RequestPart(name = "audio", required = false) MultipartFile audio,
            @RequestParam(required = false) @Min(value = 0, message = "Duração inválida.") Integer duracaoSegundos) {
        return mensagemService.enviarAudio(usuario.id(), audio, duracaoSegundos);
    }

    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    @ResponseStatus(HttpStatus.ACCEPTED)
    MensagemDto enviarTexto(@AuthenticationPrincipal UsuarioAutenticado usuario,
                            @Valid @RequestBody EnviarTextoDto corpo) {
        return mensagemService.enviarTexto(usuario.id(), corpo.texto());
    }

    @GetMapping("/{id}")
    MensagemDto buscar(@AuthenticationPrincipal UsuarioAutenticado usuario, @PathVariable @Positive Long id) {
        return mensagemService.buscar(usuario.id(), id);
    }
}
