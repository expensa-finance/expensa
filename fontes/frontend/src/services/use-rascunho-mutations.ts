import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../utils/api";
import { confirmarRascunhoSchema, type ConfirmarRascunhoInput } from "../schemas/mensagem";
import { transacaoSchema } from "../schemas/transacao";
import { mensagemQueryKey } from "./use-mensagem-query";

/**
 * `POST /rascunhos/{id}/confirmar`: o rascunho vira lançamento. Depois, invalida
 * lançamentos e orçamento para Início e Despesas mostrarem a nova despesa.
 */
export function useConfirmarRascunhoMutation(rascunhoId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: ConfirmarRascunhoInput) => {
      const corpo = confirmarRascunhoSchema.parse(input);
      return transacaoSchema.parse((await api.post(`/rascunhos/${rascunhoId}/confirmar`, corpo)).data);
    },
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ["transacoes"] }),
        queryClient.invalidateQueries({ queryKey: ["orcamento"] }),
      ]),
  });
}

/** `DELETE /rascunhos/{id}`: a pessoa cancelou, o rascunho é descartado. */
export function useDescartarRascunhoMutation(rascunhoId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      await api.delete(`/rascunhos/${rascunhoId}`);
    },
    onSuccess: () => queryClient.removeQueries({ queryKey: mensagemQueryKey(rascunhoId) }),
  });
}
