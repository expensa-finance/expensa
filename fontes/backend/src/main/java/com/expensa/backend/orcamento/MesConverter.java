package com.expensa.backend.orcamento;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;
import java.time.LocalDate;
import java.time.YearMonth;

/** Grava um mês como o dia 1 dele numa coluna {@code date}. */
@Converter
public class MesConverter implements AttributeConverter<YearMonth, LocalDate> {

    @Override
    public LocalDate convertToDatabaseColumn(YearMonth mes) {
        return mes == null ? null : mes.atDay(1);
    }

    @Override
    public YearMonth convertToEntityAttribute(LocalDate data) {
        return data == null ? null : YearMonth.from(data);
    }
}
