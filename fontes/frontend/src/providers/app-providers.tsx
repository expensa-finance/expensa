import type { ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { Toaster } from "sonner";
import { AvisoDeAtualizacao } from "../components/feedback/aviso-de-atualizacao";
import { AvisoDeConexao } from "../components/feedback/aviso-de-conexao";
import { queryClient } from "../utils/query-client";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <Toaster richColors position="top-right" />
      <AvisoDeConexao />
      {/* O service worker só existe no build de produção (`pnpm build` + `pnpm preview`). */}
      {import.meta.env.PROD && <AvisoDeAtualizacao />}
      {import.meta.env.DEV && <ReactQueryDevtools initialIsOpen={false} />}
    </QueryClientProvider>
  );
}
