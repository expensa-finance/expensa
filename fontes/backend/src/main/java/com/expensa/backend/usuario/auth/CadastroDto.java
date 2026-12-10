package com.expensa.backend.usuario.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Corpo de {@code POST /api/auth/cadastro}. Mesmas regras do {@code cadastroSchema} do front. */
public record CadastroDto(
        @NotBlank(message = "Informe seu nome.")
        @Size(max = 100, message = "Use no máximo 100 caracteres.")
        String nome,

        @NotBlank(message = "Informe seu e-mail.")
        @Email(message = "E-mail inválido.")
        @Size(max = 254, message = "E-mail longo demais.")
        String email,

        @NotNull(message = "Informe uma senha.")
        @Size(min = 8, max = 72, message = "A senha precisa ter de 8 a 72 caracteres.")
        String senha) {
}
