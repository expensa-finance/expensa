import type { Page } from "@playwright/test";

/**
 * O mock começa logado. Marca "deslogado" só na primeira carga, para não
 * desfazer o login ou o cadastro quando a página recarrega.
 */
export async function comecarDeslogado(page: Page) {
  await page.addInitScript(() => {
    if (localStorage.getItem("expensa-mock:sessao") === null) {
      localStorage.setItem("expensa-mock:sessao", "0");
    }
  });
}
