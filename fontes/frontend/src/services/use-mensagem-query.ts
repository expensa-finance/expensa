import { useQuery } from "@tanstack/react-query";
import { api, statusDoErro } from "../utils/api";
import { mensagemSchema } from "../schemas/mensagem";

export const mensagemQueryKey = (id: number) => ["mensagens", id] as const;

/** De quanto em quanto tempo perguntar à API se a IA já terminou. */
const INTERVALO_MS = 1500;

/**
 * `GET /mensagens/{id}`, repetido a cada 1,5 s enquanto estiver `PROCESSANDO`.
 * Para quando vira `RASCUNHO`, `CONFIRMADA` ou `ERRO`, ou se a API disser 404.
 * Uma falha de rede no meio do caminho não interrompe: a próxima tentativa segue.
 * O limite de espera total fica com a tela, que sabe quando começou.
 */
export function useMensagemQuery(id: number | undefined) {
  return useQuery({
    queryKey: mensagemQueryKey(id ?? 0),
    enabled: id !== undefined,
    staleTime: 0,
    queryFn: async ({ signal }) => mensagemSchema.parse((await api.get(`/mensagens/${id}`, { signal })).data),
    refetchInterval: (query) => {
      if (statusDoErro(query.state.error) === 404) return false;
      return query.state.data?.status === "PROCESSANDO" ? INTERVALO_MS : false;
    },
  });
}
