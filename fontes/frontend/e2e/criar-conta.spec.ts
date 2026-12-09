import { expect, test, type Page } from "@playwright/test";
import { comecarDeslogado } from "./sessao";

// E-mail que o mock já considera cadastrado (`usuarioMock`, em `src/mocks/dados.ts`).
const EMAIL_EM_USO = "marina@exemplo.com";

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

test("cadastro com sucesso entra no app", async ({ page }) => {
  await preencher(page);

  await expect(page).toHaveURL(/\/app$/);
});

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

test("e-mail já cadastrado mostra o erro no campo", async ({ page }) => {
  await preencher(page, { email: EMAIL_EM_USO });

  await expect(page.getByText("E-mail já cadastrado.")).toBeVisible();
  await expect(page.getByLabel("E-mail")).toHaveAttribute("aria-invalid", "true");
  await expect(page).toHaveURL(/\/criar-conta$/);
});

// Defeito conhecido: o formulário procura o campo inválido antes de o React
// marcar o `aria-invalid`, então o foco só vai para ele no segundo envio.
// Quando for corrigido, este teste "passa sem esperar": troque `test.fail` por `test`.
test.fail("no primeiro envio, o foco vai para o campo com erro", async ({ page }) => {
  await preencher(page, { senha: "1234567" });

  await expect(page.getByText("Mínimo de 8 caracteres.", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Senha", { exact: true })).toBeFocused();
});
