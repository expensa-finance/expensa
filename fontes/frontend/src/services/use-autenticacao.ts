import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../utils/api";
import { cadastroSchema, loginSchema, type CadastroInput, type LoginInput } from "../schemas/auth";
import { usuarioSchema, type Usuario } from "../schemas/usuario";
import { sessaoQueryKey } from "./use-sessao";

/**
 * `POST /auth/login`. Em caso de sucesso, grava o usuário em `sessaoQueryKey`:
 * o `RotaVisitante` percebe e leva a pessoa para o app (ou para a tela que
 * ela tinha pedido).
 */
export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: LoginInput): Promise<Usuario> => {
      const corpo = loginSchema.parse(input);
      return usuarioSchema.parse((await api.post("/auth/login", corpo)).data);
    },
    onSuccess: (usuario) => queryClient.setQueryData(sessaoQueryKey, usuario),
  });
}

/** `POST /auth/cadastro`. Já deixa o usuário logado, como o login. */
export function useCadastro() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: CadastroInput): Promise<Usuario> => {
      const corpo = cadastroSchema.parse(input);
      return usuarioSchema.parse((await api.post("/auth/cadastro", corpo)).data);
    },
    onSuccess: (usuario) => queryClient.setQueryData(sessaoQueryKey, usuario),
  });
}

/**
 * `POST /auth/logout`. Tira do cache os dados da conta, para não vazar entre
 * contas, e grava `null` na sessão: o `RotaProtegida` leva para `/entrar`.
 */
export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      await api.post("/auth/logout");
    },
    onSuccess: () => {
      // Não use `queryClient.clear()`: ele descarta a consulta da sessão que o
      // `RotaProtegida` observa, e o `null` gravado depois não chega até ele.
      queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== sessaoQueryKey[0] });
      queryClient.setQueryData(sessaoQueryKey, null);
    },
  });
}
