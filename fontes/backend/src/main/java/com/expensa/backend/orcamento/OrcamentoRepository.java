package com.expensa.backend.orcamento;

import java.time.YearMonth;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

/** Meta global do mês. Sempre por usuário. */
public interface OrcamentoRepository extends JpaRepository<OrcamentoEntity, Long> {

    Optional<OrcamentoEntity> findByUsuarioIdAndMes(Long usuarioId, YearMonth mes);
}
