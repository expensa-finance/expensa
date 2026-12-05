import { createBrowserRouter } from "react-router";

export const router = createBrowserRouter([
  { path: "/entrar", lazy: async () => ({ Component: (await import("./pages/Entrar")).Entrar }) },
  {
    path: "/criar-conta",
    lazy: async () => ({ Component: (await import("./pages/CriarConta")).CriarConta }),
  },
  // Vitrine dos componentes de `components/ui`. Só existe em desenvolvimento.
  ...(import.meta.env.DEV
    ? [
        {
          path: "/view-component",
          lazy: async () => ({
            Component: (await import("./pages/view-component")).ViewComponent,
          }),
        },
      ]
    : []),
]);
