import { useQuery } from "@tanstack/react-query";
import { api } from "../utils/api";
import { transacaoSchema } from "../schemas/transacao";

export const transacaoQueryKey = (id: number) => ["transacao", id] as const;

/** `GET /transacoes/{id}`: um lançamento só (tela "Despesa salva"). */
export function useTransacaoQuery(id: number | undefined) {
  return useQuery({
    queryKey: transacaoQueryKey(id ?? 0),
    enabled: id !== undefined,
    queryFn: async ({ signal }) => transacaoSchema.parse((await api.get(`/transacoes/${id}`, { signal })).data),
  });
}
