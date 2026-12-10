import { useEffect } from "react";
import { Navigate, Outlet, useLocation } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "../ui/button";
import { aoExpirarSessao, mensagemDeErro } from "../../utils/api";
import { sessaoQueryKey, useSessaoQuery } from "../../services/use-sessao";
import { Logo } from "./logo";
import { TelaCarregando } from "./tela-carregando";
import { TelaSemConexao } from "./tela-sem-conexao";

/** Estado guardado na navegação para voltar à tela pedida depois do login. */
export type EstadoDeRedirecionamento = { de?: string } | null;

/**
 * Rotas que exigem login (`/app/*`). Sem sessão, manda para `/entrar` e
 * lembra a URL pedida em `location.state.de`.
 */
export function RotaProtegida() {
  const location = useLocation();
  const queryClient = useQueryClient();
  const { data: usuario, isPending, isError, error, refetch, isRefetching, fetchStatus } = useSessaoQuery();

  // A API respondeu 401 no meio do uso: a sessão expirou no servidor.
  useEffect(
    () =>
      aoExpirarSessao(() => {
        if (!queryClient.getQueryData(sessaoQueryKey)) return;
        // Tira do cache os dados da conta antes de trocar a tela.
        queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== sessaoQueryKey[0] });
        queryClient.setQueryData(sessaoQueryKey, null);
        toast.info("Sua sessão expirou. Entre novamente.");
      }),
    [queryClient],
  );

  // Offline, a busca da sessão fica pausada (`fetchStatus: "paused"`) e recomeça quando a rede volta.
  if (isPending) return fetchStatus === "paused" ? <TelaSemConexao /> : <TelaCarregando />;

  if (isError) {
    return (
      <main className="grid min-h-dvh place-items-center bg-paper px-6 pt-safe pb-safe">
        <div role="alert" className="flex max-w-sm flex-col items-center gap-4 text-center">
          <Logo size="lg" somenteMarca />
          <h1 className="font-display text-xl font-semibold tracking-[-0.4px]">Não foi possível abrir o Expensa</h1>
          <p className="text-[13.5px] text-text-secondary">{mensagemDeErro(error)}</p>
          <Button icon={RotateCcw} onClick={() => refetch()} disabled={isRefetching}>
            Tentar de novo
          </Button>
        </div>
      </main>
    );
  }

  if (!usuario) {
    const estado: EstadoDeRedirecionamento = { de: location.pathname + location.search + location.hash };
    return <Navigate to="/entrar" replace state={estado} />;
  }

  return <Outlet />;
}

/**
 * Rotas de quem não está logado (`/entrar`, `/criar-conta`). Com sessão,
 * leva para a tela que a pessoa tinha pedido ou para `/app`.
 */
export function RotaVisitante() {
  const location = useLocation();
  const { data: usuario, isPending, fetchStatus } = useSessaoQuery();

  if (isPending) return fetchStatus === "paused" ? <TelaSemConexao /> : <TelaCarregando />;

  if (usuario) {
    const de = (location.state as EstadoDeRedirecionamento)?.de;
    // Só caminhos internos, para não virar um redirecionamento aberto.
    const destino = de?.startsWith("/app") ? de : "/app";
    return <Navigate to={destino} replace />;
  }

  // Erro de rede também cai aqui: a tela de login mostra o erro ao enviar.
  return <Outlet />;
}
