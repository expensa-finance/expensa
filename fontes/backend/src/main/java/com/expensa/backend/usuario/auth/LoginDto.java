package com.expensa.backend.usuario.auth;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Corpo de {@code POST /api/auth/login}. O e-mail não é validado como formato: um
 * e-mail inválido só recebe "E-mail ou senha incorretos.", como qualquer outro.
 */
public record LoginDto(
        @NotBlank(message = "Informe seu e-mail.")
        @Size(max = 254, message = "E-mail longo demais.")
        String email,

        @NotBlank(message = "Informe sua senha.")
        @Size(max = 200, message = "Senha longa demais.")
        String senha,

        Boolean lembrar) {

    public boolean querLembrar() {
        return Boolean.TRUE.equals(lembrar);
    }
}
