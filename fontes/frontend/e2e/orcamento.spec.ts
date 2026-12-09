import { expect, test, type Page } from "@playwright/test";

// Com o relógio fixo, março de 2026 tem R$ 2.240,62 em gastos e meta de R$ 3.000.
// No mock, o mês atual e os dois anteriores têm metas; os outros começam sem.
const HOJE = new Date("2026-03-20T15:00:00-03:00");

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(HOJE);
});

const metaGlobal = (page: Page) => page.getByRole("region", { name: "Meta global" });
const categoria = (page: Page, nome: string) =>
  page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: nome, exact: true }) });
const dialogo = (page: Page) => page.getByRole("dialog", { name: "Ajustar metas" });
const campoGlobal = (page: Page) => dialogo(page).getByRole("textbox", { name: "Meta global do mês (R$)" });
const campo = (page: Page, nome: string) => dialogo(page).getByRole("textbox", { name: nome, exact: true });

async function abrirAjuste(page: Page) {
  await page.getByRole("button", { name: "Ajustar metas" }).click();
  await expect(dialogo(page)).toBeVisible();
}

async function salvar(page: Page) {
  await dialogo(page).getByRole("button", { name: "Salvar metas" }).click();
}

test("mostra o uso da meta global e o ritmo do mês", async ({ page }) => {
  await page.goto("/app/orcamento");
  const cartao = metaGlobal(page);

  await expect(cartao).toContainText("Dentro da meta · 75%");
  await expect(cartao).toContainText("759,38");
  await expect(cartao).toContainText("para os próximos 11 dias");
  await expect(cartao).toContainText("69,03");
  await expect(cartao).toContainText("3.472,96");
});

test("mostra a situação de cada categoria", async ({ page }) => {
  await page.goto("/app/orcamento");

  await expect(categoria(page, "Alimentação")).toContainText("88% usado · próximo do alerta");
  await expect(categoria(page, "Mercado")).toContainText(/119% usado · R\$\s114,00 acima do limite/);
  await expect(categoria(page, "Transporte")).toContainText(/73% usado · R\$\s145,76 restantes/);
  await expect(page.getByText("6 categorias ativas")).toBeVisible();
});

test("salva a nova meta e o Início passa a usá-la", async ({ page }) => {
  await page.goto("/app/orcamento");
  await abrirAjuste(page);
  await campoGlobal(page).fill("2.000");
  await campo(page, "Mercado").fill("");
  await salvar(page);

  await expect(page.getByText("Metas salvas")).toBeVisible();
  await expect(dialogo(page)).toBeHidden();
  await expect(metaGlobal(page)).toContainText("Acima da meta · 112%");
  await expect(metaGlobal(page)).toContainText("240,62");
  await expect(categoria(page, "Mercado")).toContainText("Sem limite definido");

  // Navega clicando: recarregar a página desfaria o que foi salvo no mock.
  await page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: "Início" }).click();
  await expect(page.getByRole("link", { name: /Limite R\$\s2\.000: ver orçamento/ })).toBeVisible();
});

test("cancelar não muda as metas", async ({ page }) => {
  await page.goto("/app/orcamento");
  await abrirAjuste(page);
  await campoGlobal(page).fill("10");
  await dialogo(page).getByRole("button", { name: "Cancelar" }).click();

  await expect(dialogo(page)).toBeHidden();
  await expect(metaGlobal(page)).toContainText("Dentro da meta · 75%");
});

test("valor inválido mostra o erro e leva o foco ao campo", async ({ page }) => {
  await page.goto("/app/orcamento");
  await abrirAjuste(page);
  await campo(page, "Transporte").fill("abc");
  await salvar(page);

  await expect(dialogo(page).getByText("Informe um valor válido.")).toBeVisible();
  await expect(campo(page, "Transporte")).toBeFocused();
});

test("mês sem metas oferece definir a primeira", async ({ page }) => {
  await page.goto("/app/orcamento?mes=2025-12");

  await expect(metaGlobal(page)).toContainText("sem meta para este mês");
  await expect(page.getByText("Nenhuma categoria com limite")).toBeVisible();

  await metaGlobal(page).getByRole("button", { name: "Definir meta" }).click();
  await campoGlobal(page).fill("1500");
  await salvar(page);

  await expect(metaGlobal(page)).toContainText("1.500,00");
});

test("mês esvaziado permite copiar as metas do mês anterior", async ({ page }) => {
  await page.goto("/app/orcamento");
  await abrirAjuste(page);
  await campoGlobal(page).fill("");
  for (const nome of ["Alimentação", "Mercado", "Transporte", "Casa", "Saúde", "Outros"]) {
    await campo(page, nome).fill("");
  }
  await salvar(page);
  await expect(metaGlobal(page)).toContainText("sem meta para este mês");

  await abrirAjuste(page);
  await dialogo(page).getByRole("button", { name: "Copiar de fevereiro" }).click();
  await expect(campoGlobal(page)).toHaveValue("3000,00");
  await salvar(page);

  await expect(metaGlobal(page)).toContainText("Dentro da meta · 75%");
});

test("o limite no Início abre o Orçamento do mesmo mês", async ({ page }) => {
  await page.goto("/app?mes=2026-02");
  await page.getByRole("link", { name: /ver orçamento/ }).click();

  await expect(page).toHaveURL(/\/app\/orcamento\?mes=2026-02$/);
  await expect(page.getByRole("heading", { level: 1, name: "Orçamento" })).toBeVisible();
});
