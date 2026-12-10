import { useQuery } from "@tanstack/react-query";
import { api } from "../utils/api";
import { transacaoListSchema, type FiltroTransacoes } from "../schemas/transacao";

/** Prefixo das chaves de lançamentos: invalide `["transacoes"]` depois de criar ou editar um. */
export const transacoesQueryKey = (filtro: FiltroTransacoes = {}) => ["transacoes", filtro] as const;

/** `GET /transacoes`, da mais recente para a mais antiga. Sem `mes`, a API devolve o mês atual. */
export function useTransacoesQuery(filtro: FiltroTransacoes = {}) {
  return useQuery({
    queryKey: transacoesQueryKey(filtro),
    queryFn: async ({ signal }) =>
      transacaoListSchema.parse((await api.get("/transacoes", { params: filtro, signal })).data),
  });
}
