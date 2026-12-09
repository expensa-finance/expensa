package com.expensa.backend.usuario;

import com.expensa.backend.usuario.enums.NomeRoleEnum;
import com.expensa.backend.usuario.enums.PlanoEnum;

/** Quem está logado, como o {@code usuarioSchema} do front. */
public record UsuarioDto(Long id, String nome, String email, NomeRoleEnum role, PlanoEnum plano) {

    /** Chame dentro de uma transação: a role é carregada sob demanda. */
    public static UsuarioDto de(UsuarioEntity usuario) {
        return new UsuarioDto(usuario.getId(), usuario.getNome(), usuario.getEmail(),
                usuario.getRole().getNome(), usuario.getPlano());
    }
}
