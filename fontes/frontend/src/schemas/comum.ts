import { z } from "zod";

/** Ids do backend (bigint no Postgres, número no JSON). */
export const idSchema = z.number().int().positive();

/**
 * Valor em reais. O backend guarda `numeric(12,2)` e o Jackson serializa
 * `BigDecimal` como número; se um dia vier como texto ("42.90"), também aceita.
 */
export const dinheiroSchema = z
  .union([z.number(), z.string().regex(/^-?\d+(\.\d{1,2})?$/)])
  .transform(Number)
  .pipe(z.number().finite());

/** Data sem hora, `AAAA-MM-DD`. Para exibir, use `parseData` de `utils/formatters`. */
export const dataSchema = z.iso.date();

/** Data e hora ISO 8601 com fuso (ex.: `2025-03-13T08:12:00-03:00`). */
export const dataHoraSchema = z.iso.datetime({ offset: true });

/**
 * Corpo de erro do Spring (ProblemDetail, RFC 9457). Todos os campos são
 * opcionais porque um proxy (Nginx) pode responder com outro formato.
 */
export const problemaSchema = z.looseObject({
  title: z.string().optional(),
  status: z.number().optional(),
  detail: z.string().optional(),
  /** Erros de validação por campo, quando o backend mandar. */
  erros: z.record(z.string(), z.string()).optional(),
});
export type Problema = z.infer<typeof problemaSchema>;
