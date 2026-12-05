import { setupWorker } from "msw/browser";
import { handlers } from "./handlers";

export const worker = setupWorker(...handlers);

// Reexportados para sobrescrever rotas pelo console (ver README.md).
export { http, HttpResponse } from "msw";

/**
 * Liga os mocks. O cookie `XSRF-TOKEN` faz o papel do que o Spring grava,
 * para o axios mandar o header `X-XSRF-TOKEN` e os handlers conferirem.
 */
export async function iniciarMocks() {
  document.cookie = "XSRF-TOKEN=token-csrf-do-mock; path=/; SameSite=Lax";
  await worker.start({
    // Avisa só de rotas da API sem mock; fontes e assets do Vite passam direto.
    onUnhandledFrame: ({ frame, defaults }) => {
      const request = (frame.data as { request?: Request }).request;
      if (request && new URL(request.url).pathname.startsWith("/api")) {
        defaults.warn();
      }
    },
  });
}
