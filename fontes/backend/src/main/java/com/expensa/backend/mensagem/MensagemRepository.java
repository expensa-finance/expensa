package com.expensa.backend.mensagem;

import com.expensa.backend.mensagem.enums.StatusMensagemEnum;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

/** Mensagens. Sempre por usuário, exceto nas limpezas de rotina (sem dado de cliente na resposta). */
public interface MensagemRepository extends JpaRepository<MensagemEntity, Long> {

    Optional<MensagemEntity> findByIdAndUsuarioId(Long id, Long usuarioId);

    /** Para o limite de envios por usuário. */
    long countByUsuarioIdAndCriadoEmAfter(Long usuarioId, Instant desde);

    /** Limpeza de rotina: mensagens paradas num status desde antes de {@code limite}. */
    List<MensagemEntity> findTop500ByStatusAndAtualizadoEmBefore(StatusMensagemEnum status, Instant limite);
}
