import { z } from "zod";
import { dinheiroSchema, idSchema } from "./comum";

/** Maior valor que cabe em `numeric(12,2)`. */
const VALOR_MAXIMO = 9_999_999_999.99;

/** Meta que vem da API. Sempre maior que zero: "sem meta" é `null` ou ausência na lista. */
const metaRecebidaSchema = dinheiroSchema.pipe(z.number().positive());

/** Meta enviada pelo formulário: positiva, com no máximo duas casas decimais. */
const metaEnviadaSchema = z
  .number({ error: "Informe um valor válido." })
  .positive("O valor precisa ser maior que zero.")
  .max(VALOR_MAXIMO, "Valor alto demais.")
  .multipleOf(0.01, "Use no máximo duas casas decimais.");

/** Resposta de `GET` e `PUT /api/orcamento?mes=AAAA-MM`: as metas de um mês. */
export const orcamentoSchema = z.object({
  /** Mês no formato `AAAA-MM`. */
  mes: z.string().regex(/^\d{4}-\d{2}$/),
  /** Meta global do mês em reais; `null` se o usuário ainda não definiu. */
  limite: metaRecebidaSchema.nullable(),
  /** Só as categorias que têm limite no mês. */
  categorias: z.array(z.object({ categoriaId: idSchema, limite: metaRecebidaSchema })),
});
export type Orcamento = z.infer<typeof orcamentoSchema>;

/**
 * Corpo de `PUT /api/orcamento?mes=AAAA-MM`. Substitui as metas do mês:
 * `limite: null` remove a global, e categoria fora da lista fica sem limite.
 */
export const salvarOrcamentoSchema = z.object({
  limite: metaEnviadaSchema.nullable(),
  categorias: z
    .array(z.object({ categoriaId: idSchema, limite: metaEnviadaSchema }))
    .refine((itens) => new Set(itens.map((i) => i.categoriaId)).size === itens.length, "Categoria repetida."),
});
export type SalvarOrcamentoInput = z.infer<typeof salvarOrcamentoSchema>;
