package com.expensa.backend.orcamento;

import java.math.BigDecimal;
import java.util.List;

/**
 * As metas de um mês, como o {@code orcamentoSchema} do front. Sem meta global,
 * {@code limite} é nulo; {@code categorias} sai sempre, vazia quando não há metas.
 *
 * @param mes {@code AAAA-MM}
 */
public record OrcamentoDto(String mes, BigDecimal limite, List<LimiteDeCategoria> categorias) {

    public record LimiteDeCategoria(Long categoriaId, BigDecimal limite) {
    }
}
