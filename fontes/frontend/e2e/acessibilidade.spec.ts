import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { comecarDeslogado } from "./sessao";

// Varredura automática (axe) com as regras da WCAG 2.0/2.1/2.2 A e AA. Roda nos três
// aparelhos do `playwright.config.ts`: web (1280 px, layout de web), Android e iPhone.
// O axe acha só uma parte dos problemas (não mede ordem de leitura nem anúncio do leitor
// de tela): o roteiro manual do docs/plano-de-acessibilidade.md continua valendo.

// Com o relógio fixo, o mês tem despesas e metas (como em orcamento.spec.ts).
const HOJE = new Date("2026-03-20T15:00:00-03:00");

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(HOJE);
});

async function varrer(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  // Mostra cada violação com os elementos, para a falha ser legível no relatório.
  const resumo = violations.map((v) => `${v.id} (${v.impact}): ${v.help}\n${v.nodes.map((n) => `  ${n.target.join(" ")}`).join("\n")}`);
  expect(resumo, resumo.join("\n\n")).toEqual([]);
}

// Na web, Confirmar e Despesa registrada não existem: a revisão fica ao lado do gravador.
const SO_NO_CELULAR = ["/app/registrar/confirmar", "/app/registrar/sucesso"];

const ROTAS_LOGADAS = [
  ["Início", "/app", /Visão geral|Marina/],
  ["Despesas", "/app/despesas", "Despesas"],
  ["Relatórios", "/app/relatorios", "Relatórios"],
  ["Orçamento", "/app/orcamento", "Orçamento"],
  ["Registrar por voz", "/app/registrar", "Registrar por voz"],
  ["Confirmar despesa sem link", "/app/registrar/confirmar", "Link inválido"],
  ["Despesa registrada sem link", "/app/registrar/sucesso", "Link inválido"],
] as const;

for (const [nome, rota, texto] of ROTAS_LOGADAS) {
  test(`${nome} não tem violações do axe`, async ({ page, isMobile }) => {
    test.skip(!isMobile && SO_NO_CELULAR.includes(rota), "Só existe no celular.");
    await page.goto(rota);
    // Espera a tela carregar: o axe não pode medir o esqueleto de carregamento.
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(page.locator("[aria-busy]")).toHaveCount(0);
    await expect(page.getByText(texto).locator("visible=true").first()).toBeVisible();

    await varrer(page);
  });
}

for (const [nome, rota, texto] of [
  ["Entrar", "/entrar", "Bem-vindo de volta"],
  ["Criar conta", "/criar-conta", "Criar sua conta"],
] as const) {
  test(`${nome} não tem violações do axe`, async ({ page }) => {
    await comecarDeslogado(page);
    await page.goto(rota);
    await expect(page.getByRole("heading", { name: texto })).toBeVisible();

    await varrer(page);
  });
}

test("página não encontrada não tem violações do axe", async ({ page }) => {
  await page.goto("/nao-existe");
  await expect(page.getByRole("heading", { name: "Página não encontrada" })).toBeVisible();

  await varrer(page);
});

test("diálogo Ajustar metas não tem violações do axe", async ({ page }) => {
  await page.goto("/app/orcamento");
  await page.getByRole("button", { name: "Ajustar metas" }).click();
  await expect(page.getByRole("dialog", { name: "Ajustar metas" })).toBeVisible();

  await varrer(page);
});

test("Entrar com erro de login não tem violações do axe", async ({ page }) => {
  await comecarDeslogado(page);
  await page.goto("/entrar");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByRole("alert").first()).toBeVisible();

  await varrer(page);
});
