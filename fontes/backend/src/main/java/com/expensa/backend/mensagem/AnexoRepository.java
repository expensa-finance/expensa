package com.expensa.backend.mensagem;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface AnexoRepository extends JpaRepository<AnexoEntity, Long> {

    Optional<AnexoEntity> findByMensagemIdAndUsuarioId(Long mensagemId, Long usuarioId);

    /** Apaga o arquivo depois que ele não serve mais (mensagem confirmada ou com erro). */
    @Modifying(flushAutomatically = true)
    @Query("delete from AnexoEntity a where a.mensagem.id = :mensagemId and a.usuarioId = :usuarioId")
    void deleteByMensagemIdAndUsuarioId(Long mensagemId, Long usuarioId);
}
