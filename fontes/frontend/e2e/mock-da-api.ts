import type { Page } from "@playwright/test";

type Metodo = "get" | "post" | "put" | "delete";

/**
 * Troca a resposta de uma rota do mock, como no README de `src/mocks/`. Chame
 * com o app já aberto, e depois navegue clicando: recarregar desfaz a troca.
 * `status: 0` simula queda de rede.
 */
export async function simularResposta(page: Page, metodo: Metodo, rota: string, status: number, corpo: object = {}) {
  await page.evaluate(
    async (r) => {
      // Caminho em variável: quem resolve é o Vite, no navegador, e não o TypeScript.
      const caminho = "/src/mocks/browser.ts";
      const { worker, http, HttpResponse } = await import(/* @vite-ignore */ caminho);
      worker.use(
        http[r.metodo](r.rota, () => (r.status === 0 ? HttpResponse.error() : HttpResponse.json(r.corpo, { status: r.status }))),
      );
    },
    { metodo, rota, status, corpo },
  );
}

/** A rota nunca responde, para ver a tela enquanto carrega. */
export async function simularDemora(page: Page, metodo: Metodo, rota: string) {
  await page.evaluate(
    async (r) => {
      const caminho = "/src/mocks/browser.ts";
      const { worker, http } = await import(/* @vite-ignore */ caminho);
      worker.use(http[r.metodo](r.rota, () => new Promise<never>(() => {})));
    },
    { metodo, rota },
  );
}

/** Volta às respostas normais do mock. */
export async function restaurarMock(page: Page) {
  await page.evaluate(async () => {
    const caminho = "/src/mocks/browser.ts";
    const { worker } = await import(/* @vite-ignore */ caminho);
    worker.resetHandlers();
  });
}
