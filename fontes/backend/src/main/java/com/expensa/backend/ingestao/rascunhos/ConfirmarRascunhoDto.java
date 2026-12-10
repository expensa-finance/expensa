package com.expensa.backend.ingestao.rascunhos;

import com.expensa.backend.transacao.enums.FormaPagamentoEnum;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.OffsetDateTime;

/**
 * Corpo de {@code POST /api/rascunhos/{id}/confirmar}: o que o usuário revisou. As
 * mesmas regras do {@code confirmarRascunhoSchema} do front, validadas de novo
 * aqui. Não há {@code usuarioId}: o dono vem da sessão.
 */
public record ConfirmarRascunhoDto(
        @NotNull(message = "Informe o valor.")
        @Positive(message = "O valor precisa ser maior que zero.")
        @DecimalMax(value = "9999999999.99", message = "Valor alto demais.")
        @Digits(integer = 10, fraction = 2, message = "Use no máximo duas casas decimais.")
        BigDecimal valor,

        @NotBlank(message = "Informe o local.")
        @Size(max = 140, message = "Use no máximo 140 caracteres.")
        String descricao,

        @NotNull(message = "Escolha a categoria.")
        @Positive(message = "Categoria inválida.")
        Long categoriaId,

        FormaPagamentoEnum formaPagamento,

        @Size(max = 60, message = "Use no máximo 60 caracteres.")
        String conta,

        @NotNull(message = "Informe a data.")
        OffsetDateTime dataHora) {
}
