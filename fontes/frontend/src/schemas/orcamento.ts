import { z } from "zod";
import { dinheiroSchema } from "./comum";

/**
 * Resposta de `GET /api/orcamento?mes=AAAA-MM`: o limite de gastos do mês.
 * Por enquanto só a meta global, usada no Início (B3). A tela de Orçamento
 * (A5) acrescenta os limites por categoria.
 */
export const orcamentoSchema = z.object({
  /** Mês no formato `AAAA-MM`. */
  mes: z.string().regex(/^\d{4}-\d{2}$/),
  /** Limite do mês em reais; `null` se o usuário ainda não definiu. */
  limite: dinheiroSchema.nullable(),
});
export type Orcamento = z.infer<typeof orcamentoSchema>;
