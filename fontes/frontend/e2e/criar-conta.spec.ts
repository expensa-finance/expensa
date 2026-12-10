import { expect, test, type Page } from "@playwright/test";
import { comecarDeslogado } from "./sessao";

// Aqui ficam só os testes de validação do formulário. Cadastro com sucesso e
// e-mail já cadastrado dependem do servidor e são testados contra a API real em
// `e2e-real/auth.spec.ts`.

test.beforeEach(async ({ page }) => {
  await comecarDeslogado(page);
  await page.goto("/criar-conta");
});

async function preencher(page: Page, { email = "joana@exemplo.com", senha = "senha-segura" } = {}) {
  await page.getByLabel("Nome completo").fill("Joana Lima");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha", { exact: true }).fill(senha);
  await page.getByRole("button", { name: "Criar conta" }).click();
}

test("campos vazios mostram os erros", async ({ page }) => {
  await page.getByRole("button", { name: "Criar conta" }).click();

  await expect(page.getByText("Informe seu nome.")).toBeVisible();
  await expect(page.getByText("Informe seu e-mail.")).toBeVisible();
  await expect(page.getByText("Mínimo de 8 caracteres.", { exact: true })).toBeVisible();
});

test("senha curta não cria a conta", async ({ page }) => {
  await preencher(page, { senha: "1234567" });

  await expect(page.getByText("Mínimo de 8 caracteres.", { exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/criar-conta$/);
});

test("no primeiro envio, o foco vai para o campo com erro", async ({ page }) => {
  await preencher(page, { senha: "1234567" });

  await expect(page.getByText("Mínimo de 8 caracteres.", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Senha", { exact: true })).toBeFocused();
});
