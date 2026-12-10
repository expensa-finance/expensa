package com.expensa.backend.categoria;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

/**
 * Categorias. Toda busca recebe o usuário: ele enxerga as padrão (usuario_id nulo)
 * e as dele, nunca as de outra pessoa.
 */
public interface CategoriaRepository extends JpaRepository<CategoriaEntity, Long> {

    /** Padrão primeiro, na ordem da migration V2; depois as do usuário, por criação. */
    @Query("""
            select c from CategoriaEntity c
            where c.usuarioId is null or c.usuarioId = :usuarioId
            order by case when c.usuarioId is null then 0 else 1 end, c.id
            """)
    List<CategoriaEntity> findDisponiveisPara(Long usuarioId);

    /** A categoria, se for padrão ou do usuário. Use antes de gravar um lançamento ou meta. */
    @Query("""
            select c from CategoriaEntity c
            where c.id = :id and (c.usuarioId is null or c.usuarioId = :usuarioId)
            """)
    Optional<CategoriaEntity> findUsavel(Long id, Long usuarioId);
}
