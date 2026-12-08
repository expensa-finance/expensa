import { expect, test, type Page } from "@playwright/test";

// Os lançamentos do mock são relativos a hoje. Com o relógio fixo, março de 2026
// tem sempre 27 lançamentos, que somam R$ 2.240,62, para um limite de R$ 3.000.
const HOJE = new Date("2026-03-20T15:00:00-03:00");

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(HOJE);
});

const gastoDoMes = (page: Page) => page.getByRole("region", { name: /^Gasto em/ });
const ultimas = (page: Page) => page.getByRole("region", { name: "Últimas despesas" });

test("mostra o total do mês e quanto resta do limite", async ({ page }) => {
  await page.goto("/app");

  await expect(gastoDoMes(page)).toContainText("2.240,62");
  await expect(gastoDoMes(page)).toContainText("759,38 disponíveis");
  await expect(gastoDoMes(page)).toContainText("limite R$ 3.000");
});

test("na web, o gráfico mostra o total de cada dia da semana", async ({ page, isMobile }) => {
  test.skip(isMobile, "O gráfico só existe no layout web.");
  await page.goto("/app");

  await expect(page.getByRole("list", { name: "Total por dia da semana" }).getByRole("listitem")).toContainText([
    /segunda: R\$\s318,16/,
    /terça: R\$\s346,50/,
    /quarta: R\$\s230,30/,
    /quinta: R\$\s399,86/,
    /sexta: R\$\s194,85/,
    /sábado: R\$\s394,90/,
    /domingo: R\$\s356,05/,
  ]);
});

test("mês sem despesas convida a registrar a primeira", async ({ page }) => {
  await page.goto("/app?mes=2020-01");

  await expect(ultimas(page)).toContainText("Nenhuma despesa em janeiro.");
  await ultimas(page).getByRole("link", { name: "Registrar a primeira" }).click();
  await expect(page).toHaveURL(/\/app\/registrar$/);
});

test.describe("celular", () => {
  test.skip(({ isMobile }) => !isMobile, "Só no layout de celular.");

  test("cumprimenta e lista as quatro últimas despesas", async ({ page }) => {
    await page.goto("/app");

    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Boa tarde, Marina");
    await expect(ultimas(page).getByRole("listitem")).toContainText([
      "Padaria Santa Efigênia",
      "Uber",
      "Mercado Bom Preço",
      "Cantina do Nicola",
    ]);
    await expect(ultimas(page).getByRole("listitem")).toHaveCount(4);
  });

  test("os atalhos levam a Despesas e à gravação", async ({ page }) => {
    await page.goto("/app");
    await page.getByRole("link", { name: "Ver tudo" }).click();
    await expect(page).toHaveURL(/\/app\/despesas$/);

    await page.goBack();
    await page.getByRole("link", { name: /Falar uma despesa/ }).click();
    await expect(page).toHaveURL(/\/app\/registrar$/);
  });
});

test.describe("web", () => {
  test.skip(({ isMobile }) => isMobile, "Só no layout web.");

  test("mostra a visão geral com seis despesas", async ({ page }) => {
    await page.goto("/app");

    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Visão geral");
    await expect(page.getByText("27 lançamentos")).toBeVisible();
    await expect(ultimas(page).getByRole("listitem")).toHaveCount(6);
  });

  test("filtra as últimas despesas por categoria", async ({ page }) => {
    await page.goto("/app");
    await ultimas(page).getByRole("button", { name: "Transporte" }).click();

    const linhas = ultimas(page).getByRole("listitem");
    await expect(linhas.first()).toContainText("Uber");
    await expect(linhas.filter({ hasNotText: "Transporte" })).toHaveCount(0);
  });

  test("a busca abre Despesas já filtrada", async ({ page }) => {
    await page.goto("/app");
    const busca = page.getByRole("searchbox", { name: "Buscar despesa" });
    await busca.fill("uber");
    await busca.press("Enter");

    await expect(page).toHaveURL(/\/app\/despesas\?busca=uber$/);
  });
});
