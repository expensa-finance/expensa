import { expect, test, type Page } from "@playwright/test";
import { comecarDeslogado } from "./sessao";

// Os mesmos valores de `src/mocks/dados.ts`.
const EMAIL = "marina@exemplo.com";
const SENHA = "expensa123";

test.beforeEach(({ page }) => comecarDeslogado(page));

async function entrar(page: Page, senha: string) {
  await page.getByLabel("E-mail").fill(EMAIL);
  await page.getByLabel("Senha", { exact: true }).fill(senha);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
}

test("sem sessão, uma rota protegida leva para Entrar", async ({ page }) => {
  await page.goto("/app");

  await expect(page).toHaveURL(/\/entrar$/);
  await expect(page.getByRole("heading", { name: "Bem-vindo de volta" })).toBeVisible();
});

test("campos vazios mostram os erros", async ({ page }) => {
  await page.goto("/entrar");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();

  await expect(page.getByText("Informe seu e-mail.")).toBeVisible();
  await expect(page.getByText("Informe sua senha.")).toBeVisible();
});

test("no primeiro envio, o foco vai para o primeiro campo com erro", async ({ page }) => {
  await page.goto("/entrar");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();

  await expect(page.getByLabel("E-mail")).toBeFocused();
});

test("senha errada mostra o aviso e continua em Entrar", async ({ page }) => {
  await page.goto("/entrar");
  await entrar(page, "senha-errada");

  await expect(page.getByRole("alert")).toHaveText("E-mail ou senha incorretos.");
  await expect(page).toHaveURL(/\/entrar$/);
});

test("depois do login, volta para a tela pedida", async ({ page }) => {
  await page.goto("/app/despesas");
  await expect(page).toHaveURL(/\/entrar$/);

  await entrar(page, SENHA);

  await expect(page).toHaveURL(/\/app\/despesas$/);
});

test("sair pede confirmação, encerra a sessão e volta para Entrar", async ({ page }) => {
  await page.goto("/entrar");
  await entrar(page, SENHA);
  await expect(page).toHaveURL(/\/app$/);

  await page.getByRole("button", { name: "Sair da conta" }).click();
  const confirmacao = page.getByRole("alertdialog", { name: "Sair da conta?" });
  await expect(confirmacao).toBeVisible();
  await confirmacao.getByRole("button", { name: "Sair" }).click();

  await expect(page).toHaveURL(/\/entrar$/);
  await expect(page.getByRole("heading", { name: "Bem-vindo de volta" })).toBeVisible();
  // Sem sessão, o app não abre de novo.
  await page.goto("/app");
  await expect(page).toHaveURL(/\/entrar$/);
});

test("cancelar a saída continua no app", async ({ page }) => {
  await page.goto("/entrar");
  await entrar(page, SENHA);
  await expect(page).toHaveURL(/\/app$/);

  await page.getByRole("button", { name: "Sair da conta" }).click();
  const confirmacao = page.getByRole("alertdialog", { name: "Sair da conta?" });
  await confirmacao.getByRole("button", { name: "Cancelar" }).click();

  await expect(confirmacao).toBeHidden();
  await expect(page).toHaveURL(/\/app$/);
  await page.reload();
  await expect(page).toHaveURL(/\/app$/);
});
