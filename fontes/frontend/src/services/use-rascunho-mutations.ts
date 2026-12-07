import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../utils/api";
import { confirmarRascunhoSchema, type ConfirmarRascunhoInput } from "../schemas/mensagem";
import { transacaoSchema } from "../schemas/transacao";
import { mensagemQueryKey } from "./use-mensagem-query";
import { transacaoQueryKey } from "./use-transacao-query";

/**
 * `POST /rascunhos/{id}/confirmar`: o rascunho vira lançamento. `rascunhoId` é o
 * `id` do rascunho (`mensagem.rascunho.id`), não o da mensagem. Depois, atualiza
 * lançamentos e orçamento para Início e Despesas mostrarem a nova despesa.
 */
export function useConfirmarRascunhoMutation(rascunhoId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: ConfirmarRascunhoInput) => {
      const corpo = confirmarRascunhoSchema.parse(input);
      return transacaoSchema.parse((await api.post(`/rascunhos/${rascunhoId}/confirmar`, corpo)).data);
    },
    onSuccess: async (transacao) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["transacoes"] }),
        queryClient.invalidateQueries({ queryKey: ["orcamento"] }),
      ]);
      // A tela "Despesa salva" já abre com os dados, sem pedir de novo.
      queryClient.setQueryData(transacaoQueryKey(transacao.id), transacao);
    },
  });
}

/** `DELETE /rascunhos/{id}`: a pessoa cancelou, o rascunho é descartado. */
export function useDescartarRascunhoMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ rascunhoId }: { rascunhoId: number; mensagemId: number }) => {
      await api.delete(`/rascunhos/${rascunhoId}`);
    },
    onSuccess: (_, { mensagemId }) => queryClient.removeQueries({ queryKey: mensagemQueryKey(mensagemId) }),
  });
}
