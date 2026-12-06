import { useQuery } from "@tanstack/react-query";
import { api } from "../utils/api";
import { orcamentoSchema } from "../schemas/orcamento";

/** `GET /orcamento?mes=AAAA-MM`: o limite de gastos do mês (`limite: null` se não houver). */
export function useOrcamentoQuery(mes: string) {
  return useQuery({
    queryKey: ["orcamento", mes],
    queryFn: async ({ signal }) =>
      orcamentoSchema.parse((await api.get("/orcamento", { params: { mes }, signal })).data),
  });
}
