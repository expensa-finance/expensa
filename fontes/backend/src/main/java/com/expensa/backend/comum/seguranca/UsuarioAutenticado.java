package com.expensa.backend.comum.seguranca;

import com.expensa.backend.usuario.enums.NomeRoleEnum;
import java.io.Serial;
import java.io.Serializable;
import java.util.List;
import org.springframework.security.core.AuthenticatedPrincipal;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

/**
 * Quem está logado. É o principal guardado na sessão (serializado no banco pelo
 * Spring Session JDBC), então leva só o mínimo: nada de senha nem de entity.
 * Os controllers o recebem com {@code @AuthenticationPrincipal} e passam o
 * {@link #id()} aos services.
 */
public record UsuarioAutenticado(Long id, String email, NomeRoleEnum role)
        implements AuthenticatedPrincipal, Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    /** {@code ROLE_USUARIO} ou {@code ROLE_ADMIN}, para {@code hasRole(...)}. */
    public List<GrantedAuthority> autoridades() {
        return List.of(new SimpleGrantedAuthority("ROLE_" + role.name()));
    }

    /**
     * Nome do principal para o Spring Session ({@code spring_session.principal_name},
     * até 100 caracteres). O id cabe sempre; o e-mail pode ter até 254.
     */
    @Override
    public String getName() {
        return String.valueOf(id);
    }
}
