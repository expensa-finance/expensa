import { expect, test, type Page } from "@playwright/test";

// Os mesmos valores de `src/mocks/dados.ts`.
const EMAIL = "marina@exemplo.com";
const SENHA = "expensa123";

// O mock começa logado. Marca "deslogado" só na primeira carga, para não
// desfazer o login quando a página recarrega.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (localStorage.getItem("expensa-mock:sessao") === null) {
      localStorage.setItem("expensa-mock:sessao", "0");
    }
  });
});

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
