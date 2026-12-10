import type { Page } from "@playwright/test";
import { DE_MARCO, MES, MES_ANTERIOR } from "./dados";
import { expect, test } from "./fixtures";

// Orçamento com a API real: as metas gravadas no servidor sobrevivem ao
// recarregar e aparecem no Início. Cada teste tem a própria conta (eles gravam),
// com os lançamentos de março de `dados.ts` (R$ 498,55; Mercado R$ 330,35).

const metaGlobal = (page: Page) => page.getByRole("region", { name: "Meta global" });
const categoria = (page: Page, nome: string) =>
  page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: nome, exact: true }) });
const dialogo = (page: Page) => page.getByRole("dialog", { name: "Ajustar metas" });
const campoGlobal = (page: Page) => dialogo(page).getByRole("textbox", { name: "Meta global do mês (R$)" });
const campo = (page: Page, nome: string) => dialogo(page).getByRole("textbox", { name: nome, exact: true });

async function salvar(page: Page) {
  await dialogo(page).getByRole("button", { name: "Salvar metas" }).click();
  await expect(page.getByText("Metas salvas")).toBeVisible();
  await expect(dialogo(page)).toBeHidden();
}

test("define as metas, que continuam depois de recarregar e aparecem no Início", async ({ page, contaLogada }) => {
  await contaLogada.api.lancarTodos(DE_MARCO);
  await page.goto(`/app/orcamento?mes=${MES}`);
  await expect(metaGlobal(page)).toContainText("sem meta para este mês");

  await page.getByRole("button", { name: "Ajustar metas" }).click();
  await campoGlobal(page).fill("1000");
  await campo(page, "Mercado").fill("300");
  await salvar(page);

  await page.reload();
  await expect(metaGlobal(page)).toContainText("1.000,00");
  await expect(categoria(page, "Mercado")).toContainText(/110% usado · R\$\s30,35 acima do limite/);

  await page.goto(`/app?mes=${MES}`);
  await expect(page.getByRole("link", { name: /Limite R\$\s1\.000: ver orçamento/ })).toBeVisible();
});

test("apagar a meta global mantém as das categorias", async ({ page, contaLogada: { api } }) => {
  const mercado = (await api.categorias()).find((c) => c.nome === "Mercado")!;
  await api.salvarOrcamento(MES, { limite: 1000, categorias: [{ categoriaId: mercado.id, limite: 300 }] });
  await page.goto(`/app/orcamento?mes=${MES}`);
  await expect(metaGlobal(page)).toContainText("1.000,00");

  await page.getByRole("button", { name: "Ajustar metas" }).click();
  await campoGlobal(page).fill("");
  await salvar(page);

  await page.reload();
  await expect(metaGlobal(page)).toContainText("sem meta para este mês");
  await expect(categoria(page, "Mercado")).not.toContainText("Sem limite definido");
});

test("copia as metas do mês anterior", async ({ page, contaLogada: { api } }) => {
  await api.salvarOrcamento(MES_ANTERIOR, { limite: 1500, categorias: [] });
  await page.goto(`/app/orcamento?mes=${MES}`);

  await page.getByRole("button", { name: "Ajustar metas" }).click();
  await dialogo(page).getByRole("button", { name: "Copiar de fevereiro" }).click();
  await expect(campoGlobal(page)).toHaveValue("1500,00");
  await salvar(page);

  await page.reload();
  await expect(metaGlobal(page)).toContainText("1.500,00");
});
