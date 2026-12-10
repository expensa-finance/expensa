package com.expensa.backend.usuario;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

/**
 * Usuários. Diferente das tabelas do cliente, aqui a busca por id é legítima: o id
 * vem sempre da sessão (o próprio usuário logado), nunca do cliente.
 */
public interface UsuarioRepository extends JpaRepository<UsuarioEntity, Long> {

    /** O e-mail precisa chegar normalizado ({@link UsuarioEntity#normalizarEmail}). */
    Optional<UsuarioEntity> findByEmail(String emailNormalizado);

    boolean existsByEmail(String emailNormalizado);
}
