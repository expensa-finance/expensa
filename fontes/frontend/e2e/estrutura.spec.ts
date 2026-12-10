import { expect, test } from "@playwright/test";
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
