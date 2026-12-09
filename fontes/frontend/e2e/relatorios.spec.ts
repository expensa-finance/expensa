import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { simularResposta } from "./mock-da-api";

// Os lançamentos do mock são relativos a hoje. Com o relógio fixo, março de 2026
// tem sempre 27 lançamentos, que somam R$ 2.240,62.
const HOJE = new Date("2026-03-20T15:00:00-03:00");

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(HOJE);
});

const secao = (page: Page, nome: string) => page.getByRole("region", { name: nome });
const total = (page: Page) => secao(page, "Total gasto");
const seletorDeMes = (page: Page) => page.getByRole("combobox", { name: "Mês" });
const exportar = (page: Page, isMobile: boolean) =>
  page.getByRole("button", { name: isMobile ? "Exportar despesas do mês em CSV" : "Exportar CSV" });

/** "segunda: R$ 1.318,16" → 131816. Em centavos, para somar sem erro de arredondamento. */
const centavos = (texto: string) => Number(texto.split("R$")[1].replace(/\D/g, ""));
const somar = (textos: string[]) => textos.reduce((soma, texto) => soma + centavos(texto), 0);

test("mostra o total do mês, a comparação e a média diária", async ({ page, isMobile }) => {
  await page.goto("/app/relatorios");

  await expect(total(page)).toContainText("2.240,62");
  await expect(total(page)).toContainText("5%");
  await expect(total(page)).toContainText("acima de fevereiro");
  await expect(secao(page, "Gastos por dia")).toContainText(/média R\$\s112/);
  // Só a web diz quantos lançamentos o mês tem.
  if (!isMobile) await expect(page.getByText("Março de 2026 · 27 lançamentos")).toBeVisible();
});

test("os totais por dia da semana somam o total do mês", async ({ page }) => {
  await page.goto("/app/relatorios");

  const dias = page.getByRole("list", { name: "Total por dia da semana" }).getByRole("listitem");
  await expect(dias).toContainText(["segunda", "terça", "quarta", "quinta", "sexta", "sábado", "domingo"]);

  const textos = await dias.locator(".sr-only").allTextContents();
  expect(somar(textos)).toBe(224062);
});

test("lista as categorias da maior para a menor, somando o total", async ({ page }) => {
  await page.goto("/app/relatorios");

  const categorias = secao(page, "Por categoria").getByRole("listitem");
  await expect(categorias).toContainText(["Alimentação", "Mercado", "Transporte", "Casa", "Saúde"]);
  await expect(categorias).toHaveCount(5);

  const valores = (await categorias.allTextContents()).map(centavos);
  expect(valores).toEqual([...valores].sort((a, b) => b - a));
  expect(valores.reduce((soma, valor) => soma + valor, 0)).toBe(224062);
  await expect(page.getByRole("progressbar", { name: /^Alimentação: 35% do total/ })).toBeVisible();
});

test("destaca a categoria que mais mudou e os registros por voz", async ({ page }) => {
  await page.goto("/app/relatorios");

  await expect(secao(page, "Mercado subiu 25%")).toContainText(
    "Você registrou 18 despesas por voz este mês — 15 delas em menos de 8 segundos.",
  );
});

test("troca de mês e mantém a escolha ao recarregar", async ({ page }) => {
  await page.goto("/app/relatorios");
  await expect(total(page)).toContainText("2.240,62");

  await seletorDeMes(page).selectOption("2026-02");

  await expect(page).toHaveURL(/\/app\/relatorios\?mes=2026-02$/);
  await expect(total(page)).toContainText("3.026,07");
  await expect(total(page)).toContainText("acima de janeiro");
  await expect(secao(page, "Transporte subiu 56%")).toContainText("por voz em fevereiro");

  await page.reload();
  await expect(seletorDeMes(page)).toHaveValue("2026-02");
  await expect(total(page)).toContainText("3.026,07");
});

test("sem mês anterior, mostra a maior fatia e nenhuma comparação", async ({ page }) => {
  await page.goto("/app/relatorios?mes=2026-01");

  // O insight só aparece depois que o mês anterior carrega: espere por ele antes
  // de afirmar que não há comparação.
  await expect(secao(page, "Alimentação foi 43% dos gastos")).toBeVisible();
  await expect(total(page)).toContainText("2.293,82");
  await expect(total(page)).not.toContainText(/acima de|abaixo de|igual a/);
});

test("mês antigo sem despesas não exporta nem convida a registrar", async ({ page, isMobile }) => {
  await page.goto("/app/relatorios?mes=2020-01");

  await expect(page.getByText("Nenhuma despesa em janeiro.")).toBeVisible();
  await expect(total(page)).toContainText("0,00");
  await expect(exportar(page, isMobile)).toBeDisabled();
  await expect(page.getByRole("link", { name: "Falar uma despesa" })).toHaveCount(0);
  await expect(secao(page, "Por categoria")).toHaveCount(0);
});

test("mês atual sem despesas leva à gravação", async ({ page }) => {
  await page.goto("/app/relatorios?mes=2020-01");
  await expect(page.getByText("Nenhuma despesa em janeiro.")).toBeVisible();
  await simularResposta(page, "get", "/api/transacoes", 200, []);

  await seletorDeMes(page).selectOption("2026-03");
  await expect(page.getByText("Nenhuma despesa em março.")).toBeVisible();
  await page.getByRole("link", { name: "Falar uma despesa" }).click();

  await expect(page).toHaveURL(/\/app\/registrar$/);
});

test("mês vazio depois de um mês com gastos mostra a queda de 100%", async ({ page }) => {
  await page.goto("/app/relatorios?mes=2026-04");

  await expect(page.getByText("Nenhuma despesa em abril.")).toBeVisible();
  await expect(total(page)).toContainText("100%");
  await expect(total(page)).toContainText("abaixo de março");
});

test("exporta em CSV todas as despesas do mês", async ({ page, isMobile }) => {
  await page.goto("/app/relatorios");
  await expect(exportar(page, isMobile)).toBeEnabled();

  const espera = page.waitForEvent("download");
  await exportar(page, isMobile).click();
  const download = await espera;

  expect(download.suggestedFilename()).toBe("despesas-2026-03.csv");
  const [cabecalho, ...despesas] = (await readFile(await download.path(), "utf8")).split("\r\n");
  expect(cabecalho).toContain("Data;Hora;Estabelecimento");
  expect(despesas).toHaveLength(27);
});
