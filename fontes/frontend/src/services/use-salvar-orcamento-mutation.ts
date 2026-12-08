import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../utils/api";
import { orcamentoSchema, salvarOrcamentoSchema, type SalvarOrcamentoInput } from "../schemas/orcamento";

/**
 * `PUT /orcamento?mes=AAAA-MM`: substitui as metas do mês. Depois, atualiza o
 * orçamento em cache para o Início mostrar o novo limite.
 */
export function useSalvarOrcamentoMutation(mes: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: SalvarOrcamentoInput) => {
      const corpo = salvarOrcamentoSchema.parse(input);
      return orcamentoSchema.parse((await api.put("/orcamento", corpo, { params: { mes } })).data);
    },
    // Devolver a promessa mantém o "salvando" até a tela ter os valores novos.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["orcamento"] }),
  });
}
