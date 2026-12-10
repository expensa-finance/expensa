package com.expensa.backend.ingestao.mensagens;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Corpo JSON de {@code POST /api/mensagens}, para registrar por texto. */
public record EnviarTextoDto(
        @NotBlank(message = "Escreva a despesa.")
        @Size(max = 2000, message = "Use no máximo 2000 caracteres.")
        String texto) {
}
