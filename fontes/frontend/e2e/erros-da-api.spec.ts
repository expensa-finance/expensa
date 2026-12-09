import { expect, test, type Page } from "@playwright/test";
import { restaurarMock, simularDemora, simularResposta } from "./mock-da-api";
import { comecarDeslogado } from "./sessao";

const SERVIDOR_COM_PROBLEMAS = "O servidor está com problemas. Tente novamente em instantes.";

const irPeloMenu = (page: Page, rotulo: string) =>
  page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: rotulo }).click();

/**
 * Abre o app sem buscar o mês atual, para trocar o mock antes da primeira busca:
 * Relatórios num mês antigo. O menu leva às outras telas já no mês atual.
 */
async function abrirSemDados(page: Page) {
  await page.goto("/app/relatorios?mes=2020-01");
  await expect(page.getByRole("heading", { name: "Relatórios" })).toBeVisible();
}

test.describe("falha ao carregar", () => {
  for (const tela of ["Despesas", "Início"]) {
    test(`${tela} avisa, esconde o detalhe técnico e deixa tentar de novo`, async ({ page }) => {
      await abrirSemDados(page);
      await simularResposta(page, "get", "/api/transacoes", 500, { detail: "NullPointerException na linha 42" });
      await irPeloMenu(page, tela);

      const aviso = page.getByRole("alert").filter({ hasText: "Não foi possível carregar as despesas" });
      await expect(aviso).toContainText(SERVIDOR_COM_PROBLEMAS);
      await expect(page.getByText("NullPointerException")).toHaveCount(0);

      await restaurarMock(page);
      await aviso.getByRole("button", { name: "Tentar de novo" }).click();
      await expect(aviso).toBeHidden();
      await expect(page.getByRole("main").getByText("Uber").first()).toBeVisible();
    });
  }

  test("Relatórios avisa e deixa tentar de novo", async ({ page }) => {
    await abrirSemDados(page);
    await simularResposta(page, "get", "/api/transacoes", 500);
    // O item do menu volta ao mês atual, que ainda não foi buscado.
    await irPeloMenu(page, "Relatórios");

    const aviso = page.getByRole("alert").filter({ hasText: "Não foi possível carregar os relatórios" });
    await expect(aviso).toContainText(SERVIDOR_COM_PROBLEMAS);

    await restaurarMock(page);
    await aviso.getByRole("button", { name: "Tentar de novo" }).click();
    await expect(aviso).toBeHidden();
    await expect(page.getByRole("region", { name: "Por categoria" })).toContainText("Alimentação");
  });

  test("Orçamento não deixa ajustar metas que não carregaram", async ({ page }) => {
    await abrirSemDados(page);
    await simularResposta(page, "get", "/api/orcamento", 500);
    await irPeloMenu(page, "Início");
    await page.getByRole("link", { name: "Ver orçamento" }).click();

    await expect(page.getByRole("alert")).toContainText("Não foi possível carregar o orçamento");
    await expect(page.getByRole("button", { name: "Ajustar metas" })).toBeDisabled();
  });

  test("Início não diz 'sem limite' quando o orçamento falha, e deixa tentar de novo", async ({ page }) => {
    await abrirSemDados(page);
    await simularResposta(page, "get", "/api/orcamento", 500);
    await irPeloMenu(page, "Início");

    const aviso = page.getByRole("status").filter({ hasText: "Não foi possível carregar o limite." });
    await expect(aviso).toBeVisible();
    await expect(page.getByText("Sem limite para este mês.")).toBeHidden();

    await restaurarMock(page);
    await aviso.getByRole("button", { name: "Tentar de novo" }).click();
    await expect(page.getByRole("link", { name: /ver orçamento$/ })).toBeVisible();
    await expect(aviso).toBeHidden();
  });

  test("Início não diz 'sem limite' enquanto o orçamento carrega", async ({ page }) => {
    await abrirSemDados(page);
    await simularDemora(page, "get", "/api/orcamento");
    await irPeloMenu(page, "Início");
    await expect(page.getByRole("main").getByText("Uber").first()).toBeVisible();

    await expect(page.getByText("Sem limite para este mês.")).toBeHidden();
  });
});

test("sessão expirada leva para Entrar e, depois do login, de volta à tela", async ({ page }) => {
  await abrirSemDados(page);
  await simularResposta(page, "get", "/api/transacoes", 401);
  await irPeloMenu(page, "Despesas");

  await expect(page).toHaveURL(/\/entrar$/);
  await expect(page.getByText("Sua sessão expirou. Entre novamente.")).toBeVisible();

  await restaurarMock(page);
  await page.getByLabel("E-mail").fill("marina@exemplo.com");
  await page.getByLabel("Senha", { exact: true }).fill("expensa123");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();

  await expect(page).toHaveURL(/\/app\/despesas$/);
});

test("falha ao salvar metas mantém o formulário preenchido", async ({ page }) => {
  await page.goto("/app/orcamento");
  await page.getByRole("button", { name: "Ajustar metas" }).click();
  const dialogo = page.getByRole("dialog", { name: "Ajustar metas" });
  const campo = dialogo.getByRole("textbox", { name: "Meta global do mês (R$)" });
  await campo.fill("1234");
  await simularResposta(page, "put", "/api/orcamento", 500);

  await dialogo.getByRole("button", { name: "Salvar metas" }).click();

  await expect(dialogo.getByRole("alert")).toHaveText(SERVIDOR_COM_PROBLEMAS);
  await expect(campo).toHaveValue("1234");
});

test.describe("login", () => {
  test.beforeEach(async ({ page }) => {
    await comecarDeslogado(page);
    await page.goto("/entrar");
    await expect(page.getByRole("button", { name: "Entrar", exact: true })).toBeVisible();
  });

  const casos = [
    { nome: "sem rede", status: 0, corpo: {}, mensagem: "Sem conexão com o servidor. Verifique sua internet." },
    {
      nome: "muitas tentativas",
      status: 429,
      corpo: { title: "Limite", status: 429, detail: "Espere um minuto." },
      mensagem: "Espere um minuto.",
    },
  ];

  for (const { nome, status, corpo, mensagem } of casos) {
    test(`${nome} mostra o aviso`, async ({ page }) => {
      await simularResposta(page, "post", "/api/auth/login", status, corpo);
      await page.getByLabel("E-mail").fill("marina@exemplo.com");
      await page.getByLabel("Senha", { exact: true }).fill("expensa123");
      await page.getByRole("button", { name: "Entrar", exact: true }).click();

      await expect(page.getByRole("alert")).toHaveText(mensagem);
    });
  }
});

test("quando a IA não entende o áudio, mostra o motivo e deixa gravar de novo", async ({ page, isMobile, browserName }) => {
  test.skip(browserName === "webkit", "O WebKit do Playwright no Linux não tem MediaRecorder.");
  await page.goto("/app/registrar");
  const gravar = page.getByRole("button", { name: isMobile ? "Gravar despesa" : "Começar a gravar" });
  await expect(gravar).toBeEnabled();
  await simularResposta(page, "get", "/api/mensagens/:id", 200, {
    id: 1000,
    tipo: "AUDIO",
    status: "ERRO",
    rascunho: null,
    erro: "Não entendemos o valor da despesa.",
  });

  await gravar.click();
  await expect(page.getByRole("timer")).toHaveText("0:01");
  await page.getByRole("button", { name: isMobile ? "Finalizar gravação" : "Finalizar captura" }).click();

  await expect(page.getByRole("alert")).toContainText("Não entendemos o valor da despesa.");
});
