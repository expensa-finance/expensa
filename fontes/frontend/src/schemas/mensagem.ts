import { z } from "zod";
import { dataHoraSchema, dinheiroSchema, idSchema } from "./comum";
import { categoriaSchema } from "./categoria";
import { formaPagamentoSchema } from "./transacao";

export const tipoMensagemSchema = z.enum(["TEXTO", "AUDIO", "FOTO", "PDF"]);
export const statusMensagemSchema = z.enum(["PROCESSANDO", "RASCUNHO", "CONFIRMADA", "ERRO"]);
export type StatusMensagem = z.infer<typeof statusMensagemSchema>;

/**
 * O que a IA extraiu da mensagem, para o usuário revisar na tela
 * "Confirmar despesa". Os campos que ela não conseguiu ler vêm nulos.
 */
export const rascunhoSchema = z.object({
  id: idSchema,
  transcricao: z.string().nullable(),
  valor: dinheiroSchema.nullable(),
  descricao: z.string().nullable(),
  categoria: categoriaSchema.pick({ id: true, nome: true }).nullable(),
  formaPagamento: formaPagamentoSchema.nullable(),
  conta: z.string().nullable(),
  dataHora: dataHoraSchema,
  /** De 0 a 1 ("98% confiança"). */
  confianca: z.number().min(0).max(1).nullable(),
  duracaoAudioSegundos: z.number().nonnegative().nullable(),
});
export type Rascunho = z.infer<typeof rascunhoSchema>;

/**
 * `POST /api/mensagens` responde 202 com a mensagem em `PROCESSANDO`;
 * `GET /api/mensagens/{id}` é consultado até virar `RASCUNHO` (com o rascunho) ou `ERRO`.
 */
export const mensagemSchema = z.object({
  id: idSchema,
  tipo: tipoMensagemSchema,
  status: statusMensagemSchema,
  rascunho: rascunhoSchema.nullable(),
  /** Motivo, quando `status` é `ERRO` ("Não entendi o valor"). */
  erro: z.string().nullable(),
});
export type Mensagem = z.infer<typeof mensagemSchema>;

/** Corpo de `POST /api/rascunhos/{id}/confirmar`, com o que o usuário revisou. */
export const confirmarRascunhoSchema = z.object({
  valor: z.number({ error: "Informe o valor." }).positive("O valor precisa ser maior que zero."),
  descricao: z.string().trim().min(1, "Informe o local."),
  categoriaId: idSchema,
  formaPagamento: formaPagamentoSchema.nullable(),
  conta: z.string().trim().nullable(),
  dataHora: dataHoraSchema,
});
export type ConfirmarRascunhoInput = z.infer<typeof confirmarRascunhoSchema>;
