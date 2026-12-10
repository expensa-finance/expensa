package com.expensa.backend.ingestao;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

/** Rascunhos. Sempre por usuário: rascunho de outra pessoa é como se não existisse. */
public interface RascunhoRepository extends JpaRepository<RascunhoEntity, Long> {

    @Query("""
            select r from RascunhoEntity r
            join fetch r.mensagem
            left join fetch r.categoria
            where r.id = :id and r.usuarioId = :usuarioId
            """)
    Optional<RascunhoEntity> findByIdAndUsuarioId(Long id, Long usuarioId);

    @Query("""
            select r from RascunhoEntity r
            join fetch r.mensagem
            left join fetch r.categoria
            where r.mensagem.id = :mensagemId and r.usuarioId = :usuarioId
            """)
    Optional<RascunhoEntity> findByMensagemIdAndUsuarioId(Long mensagemId, Long usuarioId);
}
