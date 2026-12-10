import { expect, test, type Page } from "@playwright/test";
import { comecarDeslogado } from "./sessao";

const dialogo = (page: Page) => page.getByRole("dialog", { name: "Ajustar metas" });
const menu = (page: Page) => page.getByRole("navigation", { name: "Principal" });

test.describe("diálogo Ajustar metas", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/app/orcamento");
    // Espera os dados: enquanto carrega, o botão é recriado e perderia o foco.
    await expect(page.getByRole("region", { name: "Meta global" })).toContainText("Dentro da meta");
    await page.getByRole("button", { name: "Ajustar metas" }).focus();
    await page.keyboard.press("Enter");
    await expect(dialogo(page)).toBeVisible();
  });

  test("Esc fecha e devolve o foco ao botão que abriu", async ({ page }) => {
    await page.keyboard.press("Escape");

    await expect(dialogo(page)).toBeHidden();
    await expect(page.getByRole("button", { name: "Ajustar metas" })).toBeFocused();
  });

  test("o Tab não vai para a página atrás do diálogo", async ({ page }) => {
    for (let i = 0; i < 30; i++) {
      await page.keyboard.press("Tab");
      const dentro = await page.evaluate(() => document.activeElement === document.body || document.activeElement?.closest("dialog") != null);
      expect(dentro, `o foco saiu do diálogo no Tab ${i + 1}`).toBe(true);
    }
  });

  test("Shift+Tab também não vai para a página atrás do diálogo", async ({ page }) => {
    for (let i = 0; i < 30; i++) {
      await page.keyboard.press("Shift+Tab");
      const dentro = await page.evaluate(() => document.activeElement === document.body || document.activeElement?.closest("dialog") != null);
      expect(dentro, `o foco saiu do diálogo no Shift+Tab ${i + 1}`).toBe(true);
    }
  });
});

test("trocar de tela leva o foco ao título da nova tela", async ({ page }) => {
  await page.goto("/app/despesas");
  await menu(page).getByRole("link", { name: "Relatórios" }).click();

  await expect(page).toHaveURL(/\/app\/relatorios$/);
  await expect(page.getByRole("heading", { level: 1, name: "Relatórios" })).toBeFocused();
});

test("trocar só o mês da URL não leva o foco ao título", async ({ page }) => {
  await page.goto("/app/relatorios");
  const titulo = page.getByRole("heading", { level: 1, name: "Relatórios" });
  await expect(titulo).toBeVisible();
  const seletor = page.getByRole("combobox", { name: "Mês" });
  await seletor.focus();

  await seletor.selectOption({ index: 1 });

  await expect(page).toHaveURL(/\?mes=/);
  await expect(titulo).not.toBeFocused();
});

test("Entrar: Tab percorre e-mail, senha, mostrar senha, lembrar de mim e Entrar, nessa ordem", async ({ page }) => {
  await comecarDeslogado(page);
  await page.goto("/entrar");

  await page.getByLabel("E-mail").focus();
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("Senha", { exact: true })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: /senha/i })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("checkbox", { name: "Lembrar de mim" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Entrar", exact: true })).toBeFocused();
});
