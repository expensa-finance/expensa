import { z } from "zod";
import { dataHoraSchema, dinheiroSchema, idSchema } from "./comum";
import { categoriaSchema } from "./categoria";

export const tipoTransacaoSchema = z.enum(["DESPESA", "RECEITA"]);

/** Como o lançamento entrou: digitado ou a partir de uma mensagem. */
export const origemSchema = z.enum(["MANUAL", "TEXTO", "AUDIO", "FOTO", "PDF"]);
export type Origem = z.infer<typeof origemSchema>;

export const formaPagamentoSchema = z.enum(["CREDITO", "DEBITO", "PIX", "DINHEIRO", "BOLETO"]);
export type FormaPagamento = z.infer<typeof formaPagamentoSchema>;

/** Rótulos de `FormaPagamento` como aparecem no design ("Crédito · Nubank 4421"). */
export const formaPagamentoRotulo: Record<FormaPagamento, string> = {
  CREDITO: "Crédito",
  DEBITO: "Débito",
  PIX: "Pix",
  DINHEIRO: "Dinheiro",
  BOLETO: "Boleto",
};

/** Um lançamento (no design, uma "despesa"). */
export const transacaoSchema = z.object({
  id: idSchema,
  tipo: tipoTransacaoSchema,
  valor: dinheiroSchema,
  /** Estabelecimento ou descrição ("Mercado Bom Preço"). */
  descricao: z.string(),
  categoria: categoriaSchema.pick({ id: true, nome: true }),
  formaPagamento: formaPagamentoSchema.nullable(),
  /** Cartão ou conta, quando houver ("Nubank 4421"). */
  conta: z.string().nullable(),
  /** Quando a despesa aconteceu. */
  dataHora: dataHoraSchema,
  origem: origemSchema,
  /** Duração do áudio que gerou o lançamento ("Voz · 0:06"); nulo se não veio de áudio. */
  duracaoAudioSegundos: z.number().nonnegative().nullable(),
});
export type Transacao = z.infer<typeof transacaoSchema>;

export const transacaoListSchema = z.array(transacaoSchema);

/** Filtros de `GET /api/transacoes`. */
export type FiltroTransacoes = {
  /** Mês no formato `AAAA-MM` (ver `chaveMes` em `utils/formatters`). */
  mes?: string;
  categoriaId?: number;
  /** Busca por estabelecimento ou valor. */
  busca?: string;
};
