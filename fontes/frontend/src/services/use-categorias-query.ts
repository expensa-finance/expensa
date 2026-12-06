import { useQuery } from "@tanstack/react-query";
import { api } from "../utils/api";
import { categoriaListSchema } from "../schemas/categoria";

/** `GET /categorias`: as padrão e as criadas pelo usuário. Mudam pouco, então ficam 10 min em cache. */
export function useCategoriasQuery() {
  return useQuery({
    queryKey: ["categorias"],
    queryFn: async ({ signal }) => categoriaListSchema.parse((await api.get("/categorias", { signal })).data),
    staleTime: 10 * 60_000,
  });
}
