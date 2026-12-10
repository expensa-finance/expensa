import { expect, test, type Page } from "@playwright/test";
import { comecarDeslogado } from "./sessao";

// O mock começa logado. Cada rota tem o próprio título de aba, um só <main> e um <h1>.
const ROTAS_LOGADAS = [
  ["/app", "Início"],
  ["/app/despesas", "Despesas"],
  ["/app/relatorios", "Relatórios"],
  ["/app/orcamento", "Orçamento"],
  ["/app/registrar", "Registrar por voz"],
  ["/app/registrar/confirmar", "Confirmar despesa"],
  ["/app/registrar/sucesso", "Despesa registrada"],
] as const;

for (const [rota, titulo] of ROTAS_LOGADAS) {
  test(`${rota} tem título de aba, um só <main> e um <h1>`, async ({ page }) => {
    await page.goto(rota);

    await expect(page).toHaveTitle(`${titulo} · Expensa`);
    await expect(page.getByRole("main")).toHaveCount(1);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  });
}

for (const [rota, titulo] of [
  ["/entrar", "Entrar"],
  ["/criar-conta", "Criar conta"],
] as const) {
  test(`${rota} tem título de aba, um só <main> e um <h1>`, async ({ page }) => {
    await comecarDeslogado(page);
    await page.goto(rota);

    await expect(page).toHaveTitle(`${titulo} · Expensa`);
    await expect(page.getByRole("main")).toHaveCount(1);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  });
}

test("endereço inexistente tem título, <main> e <h1>", async ({ page }) => {
  await page.goto("/nao-existe");

  await expect(page).toHaveTitle("Página não encontrada · Expensa");
  await expect(page.getByRole("main")).toHaveCount(1);
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
});

test("o título acompanha a navegação", async ({ page }) => {
  await page.goto("/app/despesas");
  await expect(page).toHaveTitle("Despesas · Expensa");

  await page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: "Relatórios" }).click();
  await expect(page).toHaveTitle("Relatórios · Expensa");
});

// Ordem dos cabeçalhos: o primeiro visível é o <h1> e nenhum nível pula (h1 direto para h3).
async function niveisDosCabecalhos(page: Page) {
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.locator("[aria-busy]")).toHaveCount(0);
  return page.evaluate(() =>
    [...document.querySelectorAll("h1,h2,h3,h4,h5,h6")]
      .filter((h) => {
        const r = h.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && getComputedStyle(h).visibility !== "hidden";
      })
      .map((h) => Number(h.tagName.slice(1))),
  );
}

function conferirOrdem(niveis: number[]) {
  expect(niveis[0], "o primeiro cabeçalho da tela deve ser o h1").toBe(1);
  niveis.forEach((nivel, i) => {
    if (i > 0) expect(nivel, `h${nivel} logo depois de h${niveis[i - 1]}`).toBeLessThanOrEqual(niveis[i - 1] + 1);
  });
}

for (const [rota] of ROTAS_LOGADAS) {
  test(`${rota}: os cabeçalhos seguem a ordem`, async ({ page }) => {
    await page.clock.setFixedTime(new Date("2026-03-20T15:00:00-03:00"));
    await page.goto(rota);
    conferirOrdem(await niveisDosCabecalhos(page));
  });
}

for (const rota of ["/entrar", "/criar-conta"]) {
  test(`${rota}: os cabeçalhos seguem a ordem`, async ({ page }) => {
    await comecarDeslogado(page);
    await page.goto(rota);
    conferirOrdem(await niveisDosCabecalhos(page));
  });
}

test("diálogo Ajustar metas: os cabeçalhos seguem a ordem", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-03-20T15:00:00-03:00"));
  await page.goto("/app/orcamento");
  await page.getByRole("button", { name: "Ajustar metas" }).click();
  conferirOrdem(await niveisDosCabecalhos(page));
});
