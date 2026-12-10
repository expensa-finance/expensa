package com.expensa.backend.transacao;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

/**
 * Lançamentos. Todo método recebe o usuário: nunca use {@code findById} sozinho
 * (AGENTS.md, "Isolamento entre usuários"). Categoria e mensagem vêm no mesmo
 * select, para montar a resposta sem consultas extras.
 */
public interface TransacaoRepository extends JpaRepository<TransacaoEntity, Long> {

    @Query("""
            select t from TransacaoEntity t
            join fetch t.categoria
            left join fetch t.mensagem
            where t.id = :id and t.usuarioId = :usuarioId
            """)
    Optional<TransacaoEntity> findByIdAndUsuarioId(Long id, Long usuarioId);

    /**
     * Lançamentos do usuário em {@code [inicio, fim)}, do mais recente para o mais
     * antigo. Filtros opcionais (nulo = sem filtro):
     *
     * @param categoriaId só dessa categoria
     * @param padraoDescricao padrão de {@code like} sobre a descrição sem acento
     * @param padraoValor padrão de {@code like} sobre o valor com vírgula ("24,90"),
     *     usado junto com {@code padraoDescricao} (um ou outro precisa casar)
     */
    @Query("""
            select t from TransacaoEntity t
            join fetch t.categoria
            left join fetch t.mensagem
            where t.usuarioId = :usuarioId
              and t.dataHora >= :inicio and t.dataHora < :fim
              and (:categoriaId is null or t.categoria.id = :categoriaId)
              and (:padraoDescricao is null
                   or t.descricaoBusca like :padraoDescricao escape '\\'
                   or (:padraoValor is not null
                       and replace(cast(t.valor as String), '.', ',') like :padraoValor escape '\\'))
            order by t.dataHora desc, t.id desc
            """)
    List<TransacaoEntity> findAllDoPeriodo(
            Long usuarioId,
            Instant inicio,
            Instant fim,
            Long categoriaId,
            String padraoDescricao,
            String padraoValor);
}
