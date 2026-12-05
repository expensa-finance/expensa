import { createBrowserRouter } from "react-router";

export const router = createBrowserRouter([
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
