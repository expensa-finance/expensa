import { expect, test, type Page } from "@playwright/test";

// O mock começa logado, então estes testes não precisam fazer login.

/** A barra inferior (celular) e o menu lateral (web) têm o mesmo nome; só um fica visível. */
const menu = (page: Page) => page.getByRole("navigation", { name: "Principal" });

async function abrirPeloMenu(page: Page, rotulo: string, caminho: string) {
  const link = menu(page).getByRole("link", { name: rotulo });
  await link.click();

  await expect(page).toHaveURL((url) => url.pathname === caminho);
  await expect(link).toHaveAttribute("aria-current", "page");
}

test.describe("celular", () => {
  test.skip(({ isMobile }) => !isMobile, "Só no layout de celular.");

  test("a barra inferior leva às três telas", async ({ page }) => {
    await page.goto("/app");
    await expect(menu(page).getByRole("link")).toHaveText(["Início", "Despesas", "Relatórios"]);

    await abrirPeloMenu(page, "Despesas", "/app/despesas");
    await abrirPeloMenu(page, "Relatórios", "/app/relatorios");
    await abrirPeloMenu(page, "Início", "/app");
  });

  test("a tela de gravação esconde a barra inferior", async ({ page }) => {
    await page.goto("/app/despesas");
    await expect(menu(page)).toBeVisible();

    await page.goto("/app/registrar");
    await expect(page).toHaveURL(/\/app\/registrar$/);
    await expect(menu(page)).toBeHidden();
  });
});

test.describe("web", () => {
  test.skip(({ isMobile }) => isMobile, "Só no layout web.");

  test("o menu lateral leva a todas as telas", async ({ page }) => {
    await page.goto("/app");
    await expect(menu(page).getByRole("link")).toHaveText([
      "Início",
      "Registrar por voz",
      "Despesas",
      "Relatórios",
      "Orçamento",
    ]);

    await abrirPeloMenu(page, "Registrar por voz", "/app/registrar");
    await abrirPeloMenu(page, "Despesas", "/app/despesas");
    await abrirPeloMenu(page, "Relatórios", "/app/relatorios");
    await abrirPeloMenu(page, "Orçamento", "/app/orcamento");
    await abrirPeloMenu(page, "Início", "/app");
  });

  test("o botão Falar despesa abre a gravação", async ({ page }) => {
    await page.goto("/app/despesas");
    await page.getByRole("link", { name: "Falar despesa" }).click();

    await expect(page).toHaveURL(/\/app\/registrar$/);
  });
});

test("endereço inexistente mostra a página de erro e volta ao início", async ({ page }) => {
  await page.goto("/nao-existe");
  await expect(page.getByRole("heading", { name: "Página não encontrada" })).toBeVisible();

  await page.getByRole("link", { name: "Voltar para o início" }).click();

  await expect(page).toHaveURL(/\/app$/);
});
