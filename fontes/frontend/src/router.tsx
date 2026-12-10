import { Navigate, createBrowserRouter, type RouteObject } from "react-router";
import { AppShell, type HandleDaRota } from "./components/layout/app-shell";
import type { HandleComTitulo } from "./services/use-titulo-da-pagina";
import { AuthLayout } from "./components/layout/auth-layout";
import { Raiz } from "./components/layout/raiz";
import { RotaProtegida, RotaVisitante } from "./components/layout/guardas";
import { CriarConta } from "./pages/criar-conta";
import { Despesas } from "./pages/despesas";
import { Entrar } from "./pages/entrar";
import { Inicio } from "./pages/inicio";
import { Orcamento } from "./pages/orcamento";
import { PaginaDeErro } from "./pages/pagina-de-erro";
import { Registrar } from "./pages/registrar";
import { RegistrarConfirmar } from "./pages/registrar-confirmar";
import { RegistrarSucesso } from "./pages/registrar-sucesso";
import { Relatorios } from "./pages/relatorios";

// Fluxo de gravação no celular: tela cheia, sem a barra inferior.
const telaCheia: HandleDaRota = { semBarraInferior: true };

/** `handle` com o título da aba (ver `useTituloDaPagina`). */
const titulo = (t: string): HandleComTitulo => ({ titulo: t });

/**
 * Mapa das rotas (ver seção 8 do CLAUDE.md do frontend). Uma tela nova que
 * ainda não exista pode usar `EmConstrucao` (`pages/em-construcao.tsx`).
 */
const rotas: RouteObject[] = [
  // A landing page está fora da fase 1.
  { path: "/", element: <Navigate to="/app" replace /> },

  {
    element: <RotaVisitante />,
    children: [
      {
        element: <AuthLayout />,
        children: [
          { path: "entrar", element: <Entrar />, handle: titulo("Entrar") },
          { path: "criar-conta", element: <CriarConta />, handle: { voltarPara: "/entrar", ...titulo("Criar conta") } },
        ],
      },
    ],
  },

  {
    element: <RotaProtegida />,
    children: [
      {
        path: "app",
        element: <AppShell />,
        children: [
          { index: true, element: <Inicio />, handle: titulo("Início") },
          {
            path: "registrar",
            handle: telaCheia,
            children: [
              { index: true, element: <Registrar />, handle: titulo("Registrar por voz") },
              { path: "confirmar", element: <RegistrarConfirmar />, handle: titulo("Confirmar despesa") },
              { path: "sucesso", element: <RegistrarSucesso />, handle: titulo("Despesa registrada") },
            ],
          },
          { path: "despesas", element: <Despesas />, handle: titulo("Despesas") },
          { path: "relatorios", element: <Relatorios />, handle: titulo("Relatórios") },
          { path: "orcamento", element: <Orcamento />, handle: titulo("Orçamento") },
        ],
      },
    ],
  },

  // Vitrine dos componentes de `components/ui`. Só existe em desenvolvimento.
  ...(import.meta.env.DEV
    ? [
        {
          path: "view-component",
          lazy: async () => ({
            Component: (await import("./pages/view-component")).ViewComponent,
          }),
        },
      ]
    : []),

  { path: "*", element: <PaginaDeErro />, handle: titulo("Página não encontrada") },
];

export const router = createBrowserRouter([{ element: <Raiz />, errorElement: <PaginaDeErro />, children: rotas }]);
