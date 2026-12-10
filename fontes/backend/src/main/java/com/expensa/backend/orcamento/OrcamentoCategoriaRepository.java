package com.expensa.backend.orcamento;

import java.time.YearMonth;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

/** Metas por categoria do mês. Sempre por usuário. */
public interface OrcamentoCategoriaRepository extends JpaRepository<OrcamentoCategoriaEntity, Long> {

    @Query("""
            select o from OrcamentoCategoriaEntity o
            where o.usuarioId = :usuarioId and o.mes = :mes
            order by o.categoria.id
            """)
    List<OrcamentoCategoriaEntity> findAllByUsuarioIdAndMes(Long usuarioId, YearMonth mes);

    /**
     * Apaga as metas do mês na hora (delete em massa). Precisa ser assim para a
     * substituição: o Hibernate grava os inserts antes dos deletes, e um insert da
     * mesma categoria esbarraria na unique.
     */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("delete from OrcamentoCategoriaEntity o where o.usuarioId = :usuarioId and o.mes = :mes")
    void deleteAllByUsuarioIdAndMes(Long usuarioId, YearMonth mes);
}
