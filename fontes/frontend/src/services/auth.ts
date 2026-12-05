import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, statusDoErro } from "../utils/api";
import { cadastroSchema, loginSchema, type CadastroInput, type LoginInput } from "../schemas/auth";
import { usuarioSchema, type Usuario } from "../schemas/usuario";

export const chaveUsuario = ["me"] as const;

/** Usuário logado, ou `null` se não há sessão (401). Outros erros sobem normalmente. */
export function useMe() {
  return useQuery({
    queryKey: chaveUsuario,
    queryFn: async (): Promise<Usuario | null> => {
      try {
        const { data } = await api.get("/me");
        return usuarioSchema.parse(data);
      } catch (error) {
        if (statusDoErro(error) === 401) return null;
        throw error;
      }
    },
    retry: false,
  });
}

/** `POST /auth/login`. Em caso de sucesso, grava o usuário no cache de `useMe`. */
export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: LoginInput): Promise<Usuario> => {
      const corpo = loginSchema.parse(input);
      const { data } = await api.post("/auth/login", corpo);
      return usuarioSchema.parse(data);
    },
    onSuccess: (usuario) => queryClient.setQueryData(chaveUsuario, usuario),
  });
}

/** `POST /auth/cadastro`. Já deixa o usuário logado. */
export function useCadastro() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: CadastroInput): Promise<Usuario> => {
      const corpo = cadastroSchema.parse(input);
      const { data } = await api.post("/auth/cadastro", corpo);
      return usuarioSchema.parse(data);
    },
    onSuccess: (usuario) => queryClient.setQueryData(chaveUsuario, usuario),
  });
}

/** `POST /auth/logout`. Limpa todo o cache, para não vazar dados entre contas. */
export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      await api.post("/auth/logout");
    },
    onSuccess: () => {
      queryClient.clear();
      queryClient.setQueryData(chaveUsuario, null);
    },
  });
}
