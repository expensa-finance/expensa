import { expect, test, SENHA, type Conta } from "./fixtures";
import type { Page } from "@playwright/test";

// Login e cadastro contra a API de verdade. Cada teste usa uma conta própria
// (e-mail com UUID), apagada do banco ao fim (ver `fixtures.ts` e `banco.ts`).

const TRINTA_DIAS_EM_SEGUNDOS = 30 * 24 * 60 * 60;

async function entrar(page: Page, conta: Pick<Conta, "email">, senha: string, { lembrar = false } = {}) {
  await page.getByLabel("E-mail").fill(conta.email);
  await page.getByLabel("Senha", { exact: true }).fill(senha);
  // O formulário vem com "Lembrar de mim" marcado: aqui o padrão do teste é desmarcado.
  await page.getByLabel("Lembrar de mim").setChecked(lembrar);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
}

async function sair(page: Page) {
  await page.getByRole("button", { name: "Sair da conta" }).click();
  await page.getByRole("alertdialog", { name: "Sair da conta?" }).getByRole("button", { name: "Sair" }).click();
  await expect(page).toHaveURL(/\/entrar$/);
}

test.describe("cadastro", () => {
  test("cria a conta e entra no app", async ({ page, contaNova }) => {
    await page.goto("/criar-conta");
    await page.getByLabel("Nome completo").fill(contaNova.nome);
    await page.getByLabel("E-mail").fill(contaNova.email);
    await page.getByLabel("Senha", { exact: true }).fill(contaNova.senha);
    await page.getByRole("button", { name: "Criar conta" }).click();

    await expect(page).toHaveURL(/\/app$/);
    // A conta existe de verdade: o servidor reconhece a sessão ao recarregar.
    await page.reload();
    await expect(page).toHaveURL(/\/app$/);
  });

  test("e-mail já cadastrado mostra o erro no campo", async ({ page, contaCadastrada }) => {
    await page.goto("/criar-conta");
    await page.getByLabel("Nome completo").fill("Outra Pessoa");
    await page.getByLabel("E-mail").fill(contaCadastrada.email);
    await page.getByLabel("Senha", { exact: true }).fill(SENHA);
    await page.getByRole("button", { name: "Criar conta" }).click();

    await expect(page.getByText("E-mail já cadastrado.")).toBeVisible();
    await expect(page.getByLabel("E-mail")).toHaveAttribute("aria-invalid", "true");
    await expect(page).toHaveURL(/\/criar-conta$/);
  });
});

test.describe("login", () => {
  test("entra com e-mail e senha corretos", async ({ page, contaCadastrada }) => {
    await page.goto("/entrar");
    await entrar(page, contaCadastrada, contaCadastrada.senha);

    await expect(page).toHaveURL(/\/app$/);
  });

  test("senha errada mostra o aviso e continua em Entrar", async ({ page, contaCadastrada }) => {
    await page.goto("/entrar");
    await entrar(page, contaCadastrada, "senha-errada-123");

    await expect(page.getByRole("alert")).toHaveText("E-mail ou senha incorretos.");
    await expect(page).toHaveURL(/\/entrar$/);
  });

  test("rota protegida sem sessão leva para Entrar e volta depois do login", async ({ page, contaCadastrada }) => {
    await page.goto("/app/despesas");
    await expect(page).toHaveURL(/\/entrar$/);

    await entrar(page, contaCadastrada, contaCadastrada.senha);

    await expect(page).toHaveURL(/\/app\/despesas$/);
  });

  test("a sessão continua depois de recarregar a página", async ({ page, contaCadastrada }) => {
    await page.goto("/entrar");
    await entrar(page, contaCadastrada, contaCadastrada.senha);
    await expect(page).toHaveURL(/\/app$/);

    await page.reload();

    await expect(page).toHaveURL(/\/app$/);
  });

  test("5 senhas erradas bloqueiam a conta, até com a senha certa", async ({ page, contaCadastrada }) => {
    await page.goto("/entrar");
    for (let tentativa = 1; tentativa <= 5; tentativa++) {
      await entrar(page, contaCadastrada, `errada-${tentativa}-xyz`);
      await expect(page.getByRole("alert")).toHaveText("E-mail ou senha incorretos.");
    }

    await entrar(page, contaCadastrada, contaCadastrada.senha);

    await expect(page.getByRole("alert")).toContainText("Muitas tentativas. Tente de novo em");
    await expect(page).toHaveURL(/\/entrar$/);
  });
});

test.describe("logout", () => {
  test("sair encerra a sessão: o app não abre mais", async ({ page, contaCadastrada }) => {
    await page.goto("/entrar");
    await entrar(page, contaCadastrada, contaCadastrada.senha);
    await expect(page).toHaveURL(/\/app$/);

    await sair(page);

    await page.goto("/app");
    await expect(page).toHaveURL(/\/entrar$/);
  });

  // Regressão do 403 "Sua sessão de segurança expirou": o Spring apaga o cookie
  // XSRF-TOKEN no logout e o app não recarrega a página antes do próximo login.
  test("sair e entrar de novo, sem recarregar a página, funciona", async ({ page, contaCadastrada }) => {
    await page.goto("/entrar");
    await entrar(page, contaCadastrada, contaCadastrada.senha);
    await expect(page).toHaveURL(/\/app$/);
    await sair(page);

    await entrar(page, contaCadastrada, contaCadastrada.senha);

    await expect(page).toHaveURL(/\/app$/);
    await expect(page.getByText("Sua sessão de segurança expirou")).toHaveCount(0);
  });
});

test.describe("lembrar de mim", () => {
  test("marcado: o cookie SESSION dura 30 dias", async ({ page, context, contaCadastrada }) => {
    await page.goto("/entrar");
    await entrar(page, contaCadastrada, contaCadastrada.senha, { lembrar: true });
    await expect(page).toHaveURL(/\/app$/);

    const sessao = (await context.cookies()).find((c) => c.name === "SESSION");
    expect(sessao, "cookie SESSION").toBeDefined();
    const duracao = sessao!.expires - Date.now() / 1000;
    expect(duracao).toBeGreaterThan(TRINTA_DIAS_EM_SEGUNDOS - 3600);
    expect(duracao).toBeLessThanOrEqual(TRINTA_DIAS_EM_SEGUNDOS + 60);
  });

  test("desmarcado: o cookie SESSION some ao fechar o navegador", async ({ page, context, contaCadastrada }) => {
    await page.goto("/entrar");
    await entrar(page, contaCadastrada, contaCadastrada.senha, { lembrar: false });
    await expect(page).toHaveURL(/\/app$/);

    const sessao = (await context.cookies()).find((c) => c.name === "SESSION");
    expect(sessao, "cookie SESSION").toBeDefined();
    expect(sessao!.expires).toBe(-1);
    expect(sessao!.httpOnly).toBe(true);
  });
});
