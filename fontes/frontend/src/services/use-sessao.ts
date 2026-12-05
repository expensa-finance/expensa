import { useQuery } from "@tanstack/react-query";
import { api, statusDoErro } from "../utils/api";
import { usuarioSchema, type Usuario } from "../schemas/usuario";

/**
 * Chave da sessão no cache do TanStack Query. O valor é o usuário logado ou
 * `null` (sem sessão).
 *
 * Depois do login ou do cadastro (A3), grave o usuário aqui com
 * `queryClient.setQueryData(sessaoQueryKey, usuario)`: o guard das rotas de
 * visitante percebe a mudança e leva a pessoa para o app.
 */
export const sessaoQueryKey = ["sessao"] as const;

async function buscarSessao(): Promise<Usuario | null> {
  try {
    return usuarioSchema.parse((await api.get("/me")).data);
  } catch (error) {
    // 401 aqui é "não está logado", não um erro da tela.
    if (statusDoErro(error) === 401) return null;
    throw error;
  }
}

/** Quem está logado (`null` se ninguém). Usado pelos guards de `router.tsx`. */
export function useSessaoQuery() {
  return useQuery({
    queryKey: sessaoQueryKey,
    queryFn: buscarSessao,
    staleTime: 5 * 60_000,
  });
}

/**
 * Usuário logado, para telas dentro de `/app`. Lá o guard já garantiu a
 * sessão, então o valor nunca é `null`.
 */
export function useUsuario(): Usuario {
  const { data } = useSessaoQuery();
  if (!data) throw new Error("useUsuario só funciona dentro das rotas protegidas (/app).");
  return data;
}
