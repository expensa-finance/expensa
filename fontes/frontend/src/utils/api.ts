import axios, { isAxiosError } from "axios";
import { problemaSchema } from "../schemas/comum";

/**
 * Cliente HTTP do app. Use só dentro dos hooks de `src/services/`.
 *
 * Sessão: o Spring guarda a sessão num cookie HttpOnly; `withCredentials`
 * faz o navegador mandá-lo em toda requisição.
 *
 * CSRF: o Spring (`CookieCsrfTokenRepository`) grava o token no cookie
 * `XSRF-TOKEN`; o axios lê esse cookie e devolve o valor no header
 * `X-XSRF-TOKEN` em POST/PUT/PATCH/DELETE. Isso só funciona com a API na
 * mesma origem do app (`/api`, via Nginx em produção e proxy do Vite em
 * desenvolvimento), porque o JavaScript não lê cookies de outra origem.
 */
export const api = axios.create({
  // `||` e não `??`: o `.env` costuma ter `VITE_BACKEND_BASE_URL=` vazio.
  baseURL: import.meta.env.VITE_BACKEND_BASE_URL || "/api",
  withCredentials: true,
  xsrfCookieName: "XSRF-TOKEN",
  xsrfHeaderName: "X-XSRF-TOKEN",
  timeout: 20_000,
  headers: { Accept: "application/json" },
});

type OuvinteSessao = () => void;
const ouvintesSessaoExpirada = new Set<OuvinteSessao>();

/**
 * Registra uma função chamada quando a API responde 401 (sessão expirada ou
 * inexistente), exceto nas rotas `/auth/*`. O guard de rotas (B1) usa isso
 * para limpar o cache e mandar para `/entrar`. Devolve a função que cancela
 * o registro.
 */
export function aoExpirarSessao(ouvinte: OuvinteSessao): () => void {
  ouvintesSessaoExpirada.add(ouvinte);
  return () => ouvintesSessaoExpirada.delete(ouvinte);
}

api.interceptors.response.use(undefined, (error: unknown) => {
  // 401 em /auth/* é senha errada, não sessão expirada: quem trata é a tela.
  const ehAuth = isAxiosError(error) && (error.config?.url ?? "").startsWith("/auth/");
  if (isAxiosError(error) && error.response?.status === 401 && !ehAuth) {
    ouvintesSessaoExpirada.forEach((ouvinte) => ouvinte());
  }
  return Promise.reject(error);
});

/** Status HTTP de um erro do axios, ou `undefined` se não houve resposta. */
export function statusDoErro(error: unknown): number | undefined {
  return isAxiosError(error) ? error.response?.status : undefined;
}

/** Erros de validação por campo que o backend mandou, se houver. */
export function errosDeCampo(error: unknown): Record<string, string> {
  if (!isAxiosError(error)) return {};
  const problema = problemaSchema.safeParse(error.response?.data);
  return problema.success ? (problema.data.erros ?? {}) : {};
}

/**
 * Mensagem em português para mostrar ao usuário (toast ou texto de erro).
 * Usa o `detail` do backend quando ele vier; senão, uma mensagem pelo status.
 */
export function mensagemDeErro(error: unknown): string {
  if (!isAxiosError(error)) return "Algo deu errado. Tente novamente.";

  if (!error.response) {
    if (error.code === "ECONNABORTED") return "O servidor demorou para responder. Tente novamente.";
    return "Sem conexão com o servidor. Verifique sua internet.";
  }

  const { status, data } = error.response;
  const problema = problemaSchema.safeParse(data);
  // 5xx não mostra o `detail`: pode ter detalhe técnico do servidor.
  if (status < 500 && problema.success && problema.data.detail) return problema.data.detail;

  switch (status) {
    case 400:
    case 422:
      return "Confira os dados informados.";
    case 401:
      return "Sua sessão expirou. Entre novamente.";
    case 403:
      return "Você não tem permissão para fazer isso.";
    case 404:
      return "Não encontramos o que você procurou.";
    case 409:
      return "Esse registro já existe.";
    case 429:
      return "Muitas tentativas. Aguarde um pouco e tente de novo.";
    default:
      return status >= 500
        ? "O servidor está com problemas. Tente novamente em instantes."
        : "Algo deu errado. Tente novamente.";
  }
}
