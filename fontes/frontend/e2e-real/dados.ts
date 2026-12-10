import type { NovoLancamento } from "./api";

/**
 * Lançamentos fixos num mês passado, para os números das telas não dependerem
 * de hoje. Os testes abrem as telas com `?mes=2025-03`.
 *
 * Março de 2025 começa num sábado. Por dia da semana: segunda R$ 174,90 (dias 3
 * e 31), quarta R$ 233,75 (dias 5 e 12) e quinta R$ 89,90 (dia 20).
 */
export const MES = "2025-03";
export const MES_ANTERIOR = "2025-02";

export const DE_MARCO: NovoLancamento[] = [
  { descricao: "Restaurante Sabor de Casa", categoria: "Alimentação", valor: 54.9, formaPagamento: "CREDITO", conta: "Nubank 4421", dataHora: "2025-03-03T12:30:00-03:00" },
  { descricao: "Mercado Bom Preço", categoria: "Mercado", valor: 210.35, formaPagamento: "PIX", dataHora: "2025-03-05T19:10:00-03:00" },
  { descricao: "Uber", categoria: "Transporte", valor: 23.4, formaPagamento: "CREDITO", conta: "Nubank 4421", dataHora: "2025-03-12T08:05:00-03:00" },
  { descricao: "Drogaria São Paulo", categoria: "Saúde", valor: 89.9, formaPagamento: "DEBITO", dataHora: "2025-03-20T10:00:00-03:00" },
  // 23h30 em Brasília já é 1º de abril em UTC: tem de continuar em março.
  { descricao: "Pão de Açúcar", categoria: "Mercado", valor: 120, formaPagamento: "DEBITO", dataHora: "2025-03-31T23:30:00-03:00" },
];

export const DE_FEVEREIRO: NovoLancamento[] = [
  { descricao: "Cantina do Nicola", categoria: "Alimentação", valor: 150, formaPagamento: "PIX", dataHora: "2025-02-14T20:00:00-03:00" },
];

/** Soma de março, como aparece na tela. */
export const TOTAL_DE_MARCO = "498,55";
