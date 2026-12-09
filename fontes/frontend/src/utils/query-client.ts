import { QueryClient, onlineManager } from "@tanstack/react-query";

// O TanStack Query começa supondo que há rede e só muda com os eventos
// `online`/`offline`. Se o PWA abrir já sem internet, esse evento nunca vem:
// a sessão falharia com erro em vez de esperar a conexão (e a tela "Sem
// conexão" não apareceria). `navigator.onLine === false` é confiável; `true` não.
if (typeof navigator !== "undefined" && !navigator.onLine) onlineManager.setOnline(false);

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
    mutations: {
      // Offline, o padrão (`"online"`) deixa a mutation pausada sem avisar:
      // o botão ficaria em "Entrando..." para sempre. Com `"always"`, o axios
      // falha na hora e a tela mostra "Sem conexão com o servidor".
      networkMode: "always",
    },
  },
});
