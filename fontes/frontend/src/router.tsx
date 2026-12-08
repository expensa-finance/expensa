import { Navigate, createBrowserRouter, type RouteObject } from "react-router";
import { AppShell, type HandleDaRota } from "./components/layout/app-shell";
import { AuthLayout } from "./components/layout/auth-layout";
import { RotaProtegida, RotaVisitante } from "./components/layout/guardas";
import { CriarConta } from "./pages/criar-conta";
import { Despesas } from "./pages/despesas";
import { Entrar } from "./pages/entrar";
import { Inicio } from "./pages/inicio";
import { EmConstrucao } from "./pages/em-construcao";
import { PaginaDeErro } from "./pages/pagina-de-erro";
import { Registrar } from "./pages/registrar";
import { RegistrarConfirmar } from "./pages/registrar-confirmar";
import { RegistrarSucesso } from "./pages/registrar-sucesso";
import { Relatorios } from "./pages/relatorios";

// Fluxo de gravação no celular: tela cheia, sem a barra inferior.
const telaCheia: HandleDaRota = { semBarraInferior: true };

/**
 * Mapa das rotas (ver seção 8 do CLAUDE.md do frontend). As telas que ainda
 * não existem usam `EmConstrucao`: quem fizer a tarefa troca o `element`.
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
          { path: "entrar", element: <Entrar /> },
          { path: "criar-conta", element: <CriarConta />, handle: { voltarPara: "/entrar" } },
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
          { index: true, element: <Inicio /> },
          {
            path: "registrar",
            handle: telaCheia,
            children: [
              { index: true, element: <Registrar /> },
              { path: "confirmar", element: <RegistrarConfirmar /> },
              { path: "sucesso", element: <RegistrarSucesso /> },
            ],
          },
          { path: "despesas", element: <Despesas /> },
          { path: "relatorios", element: <Relatorios /> },
          { path: "orcamento", element: <EmConstrucao titulo="Orçamento" tarefa="A5" /> },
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

  { path: "*", element: <PaginaDeErro /> },
];

export const router = createBrowserRouter([{ errorElement: <PaginaDeErro />, children: rotas }]);
