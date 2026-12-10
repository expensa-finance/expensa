package com.expensa.backend.orcamento;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import java.math.BigDecimal;
import java.util.List;

/**
 * Corpo de {@code PUT /api/orcamento?mes=AAAA-MM}, como o {@code salvarOrcamentoSchema}
 * do front. Substitui as metas do mês: {@code limite} nulo remove a meta global, e
 * categoria fora da lista fica sem limite.
 */
public record SalvarOrcamentoDto(
        @Positive(message = "O valor precisa ser maior que zero.")
        @DecimalMax(value = SalvarOrcamentoDto.VALOR_MAXIMO, message = "Valor alto demais.")
        @Digits(integer = 10, fraction = 2, message = "Use no máximo duas casas decimais.")
        BigDecimal limite,

        @NotNull(message = "Informe a lista de categorias (pode ser vazia).")
        List<@Valid @NotNull(message = "Item inválido.") LimiteDeCategoriaDto> categorias) {

    /** Maior valor que cabe em {@code numeric(12,2)}. */
    static final String VALOR_MAXIMO = "9999999999.99";

    public record LimiteDeCategoriaDto(
            @NotNull(message = "Informe a categoria.")
            @Positive(message = "Categoria inválida.")
            Long categoriaId,

            @NotNull(message = "Informe o valor.")
            @Positive(message = "O valor precisa ser maior que zero.")
            @DecimalMax(value = VALOR_MAXIMO, message = "Valor alto demais.")
            @Digits(integer = 10, fraction = 2, message = "Use no máximo duas casas decimais.")
            BigDecimal limite) {
    }
}
