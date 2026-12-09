import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";

// Os lançamentos do mock são relativos a hoje. Com o relógio fixo, março de 2026
// tem sempre 27 lançamentos, que somam R$ 2.240,62.
const HOJE = new Date("2026-03-20T15:00:00-03:00");

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(HOJE);
});

/**
 * Abre a tela e espera os dados chegarem. Sem isso, a linha "Carregando…" da
 * tabela conta como uma despesa e o teste falha de vez em quando.
 */
async function abrir(page: Page, filtros = "") {
  await page.goto(`/app/despesas${filtros}`);
  await expect(page.getByText(/lançamentos? em /)).toBeVisible();
}

/** Uma linha por despesa: item de lista no celular, linha da tabela (sem o cabeçalho) na web. */
function linhas(page: Page, isMobile: boolean) {
  const main = page.getByRole("main");
  if (isMobile) return main.getByRole("listitem");
  return main.getByRole("row").filter({ hasNot: page.getByRole("columnheader") });
}

/** No celular, o campo de busca só aparece depois de tocar na lupa. */
async function buscar(page: Page, isMobile: boolean, texto: string) {
  if (isMobile) await page.getByRole("button", { name: "Buscar despesa" }).click();
  await page.getByRole("searchbox", { name: "Buscar local ou valor" }).fill(texto);
}

async function filtrarPorPagamento(page: Page, isMobile: boolean, forma: string) {
  if (isMobile) {
    await page.getByRole("button", { name: "Filtrar por forma de pagamento" }).click();
    await page.getByRole("group", { name: "Forma de pagamento" }).getByRole("button", { name: forma }).click();
  } else {
    await page.getByRole("combobox", { name: "Pagamento:" }).selectOption({ label: forma });
  }
}

test("lista todas as despesas do mês", async ({ page, isMobile }) => {
  await abrir(page);

  await expect(linhas(page, isMobile)).toHaveCount(27);
  await expect(linhas(page, isMobile).first()).toContainText("Padaria Santa Efigênia");
});

test("busca pelo nome, sem diferenciar acento", async ({ page, isMobile }) => {
  await abrir(page);
  await buscar(page, isMobile, "acucar");

  await expect(linhas(page, isMobile)).toHaveCount(1);
  await expect(linhas(page, isMobile)).toContainText("Pão de Açúcar");
});

test("busca pelo valor", async ({ page, isMobile }) => {
  await abrir(page);
  await buscar(page, isMobile, "24,90");

  await expect(linhas(page, isMobile)).toHaveCount(1);
  await expect(linhas(page, isMobile)).toContainText("Padaria Santa Efigênia");
});

test("filtra por categoria", async ({ page, isMobile }) => {
  await abrir(page);
  await page.getByRole("group", { name: "Filtrar por categoria" }).getByRole("button", { name: /^Saúde/ }).click();

  await expect(linhas(page, isMobile)).toHaveCount(1);
  await expect(linhas(page, isMobile)).toContainText("Drogaria São Paulo");
});

test("filtra por forma de pagamento e mantém o filtro ao recarregar", async ({ page, isMobile }) => {
  await abrir(page);
  await filtrarPorPagamento(page, isMobile, "Pix");

  await expect(linhas(page, isMobile)).toHaveCount(5);
  await expect(page).toHaveURL(/pagamento=PIX/);

  await page.reload();
  await expect(linhas(page, isMobile)).toHaveCount(5);
});

test("busca sem resultado permite limpar os filtros", async ({ page, isMobile }) => {
  await abrir(page);
  await buscar(page, isMobile, "nada com este nome");
  await expect(page.getByText("Nenhuma despesa encontrada com esses filtros.")).toBeVisible();

  await page.getByRole("button", { name: "Limpar filtros" }).click();

  await expect(linhas(page, isMobile)).toHaveCount(27);
});

test("troca o mês pelo seletor", async ({ page }) => {
  await abrir(page);
  await page.getByRole("combobox", { name: "Mês" }).selectOption("2026-02");

  await expect(page).toHaveURL(/mes=2026-02/);
  await expect(page.getByText(/lançamentos em fevereiro/)).toBeVisible();
});

test("mês sem despesas convida a registrar", async ({ page }) => {
  await abrir(page, "?mes=2020-01");
  await expect(page.getByText("Nenhuma despesa em janeiro.")).toBeVisible();

  await page.getByRole("link", { name: "Falar uma despesa" }).click();

  await expect(page).toHaveURL(/\/app\/registrar$/);
});

test.describe("celular", () => {
  test.skip(({ isMobile }) => !isMobile, "Só no layout de celular.");

  test("o rodapé soma só o que está filtrado", async ({ page }) => {
    await abrir(page);
    await expect(page.getByText("Total do mês").locator("..")).toContainText("2.240,62");

    await buscar(page, true, "uber");

    await expect(page.getByText("Total filtrado").locator("..")).toContainText("60,39");
  });

  test("fechar a busca limpa o texto", async ({ page }) => {
    await abrir(page);
    await buscar(page, true, "uber");
    await expect(linhas(page, true)).toHaveCount(3);

    await page.getByRole("button", { name: "Fechar busca" }).click();

    await expect(linhas(page, true)).toHaveCount(27);
  });
});

test.describe("web", () => {
  test.skip(({ isMobile }) => isMobile, "Só no layout web.");

  test("os indicadores são do mês inteiro, mesmo com filtro", async ({ page }) => {
    await abrir(page, "?busca=uber");

    await expect(linhas(page, false)).toHaveCount(3);
    await expect(page.getByText(/27 lançamentos em março.*2\.240,62 no total/)).toBeVisible();
    await expect(page.getByText("27 despesas")).toBeVisible();
  });

  test("exporta em CSV só o que está filtrado", async ({ page }) => {
    await abrir(page, "?busca=uber");
    await expect(linhas(page, false)).toHaveCount(3);

    const espera = page.waitForEvent("download");
    await page.getByRole("button", { name: "Exportar CSV" }).click();
    const download = await espera;

    expect(download.suggestedFilename()).toBe("despesas-2026-03.csv");
    const [cabecalho, ...despesas] = (await readFile(await download.path(), "utf8")).split("\r\n");
    expect(cabecalho).toContain("Data;Hora;Estabelecimento");
    expect(despesas).toHaveLength(3);
    for (const linha of despesas) expect(linha).toContain(";Uber;");
  });
});
