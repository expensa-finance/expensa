import type { Page } from "@playwright/test";
import { MES, TOTAL_DE_MARCO } from "./dados";
import { expect, test, testComLancamentos } from "./fixtures";

// Início, Despesas e Relatórios com os dados da API real. A conta tem os
// lançamentos de `dados.ts` (março e fevereiro de 2025) e os testes só leem.
// O e2e real roda só no Chromium de desktop, então as telas estão no layout web.

const regiao = (page: Page, nome: string | RegExp) => page.getByRole("region", { name: nome });
const diasDaSemana = (page: Page) => page.getByRole("list", { name: "Total por dia da semana" }).getByRole("listitem");

testComLancamentos.describe("Início", () => {
  testComLancamentos("mostra o total do mês e as últimas despesas", async ({ page }) => {
    await page.goto(`/app?mes=${MES}`);

    await expect(regiao(page, /^Gasto em/)).toContainText(TOTAL_DE_MARCO);
    const ultimas = regiao(page, "Últimas despesas").getByRole("listitem");
    await expect(ultimas).toHaveCount(5);
    await expect(ultimas.first()).toContainText("Pão de Açúcar");
  });

  testComLancamentos("o gráfico soma cada dia da semana no fuso de Brasília", async ({ page }) => {
    await page.goto(`/app?mes=${MES}`);

    await expect(diasDaSemana(page)).toContainText([
      /segunda: R\$\s174,90/,
      /terça: R\$\s0,00/,
      /quarta: R\$\s233,75/,
      /quinta: R\$\s89,90/,
      /sexta: R\$\s0,00/,
      /sábado: R\$\s0,00/,
      /domingo: R\$\s0,00/,
    ]);
  });

  testComLancamentos("filtra as últimas despesas pelas categorias de maior gasto", async ({ page }) => {
    await page.goto(`/app?mes=${MES}`);
    const filtros = regiao(page, "Últimas despesas").getByRole("group", { name: "Filtrar por categoria" });

    // Só as três categorias com mais gasto viram chip: Transporte (R$ 23,40) fica de fora.
    await expect(filtros.getByRole("button")).toHaveText(["Todos", "Mercado", "Saúde", "Alimentação"]);
    await filtros.getByRole("button", { name: "Mercado" }).click();

    const linhas = regiao(page, "Últimas despesas").getByRole("listitem");
    await expect(linhas).toHaveCount(2);
    await expect(linhas).toContainText(["Pão de Açúcar", "Mercado Bom Preço"]);
  });

  testComLancamentos("mês vizinho sem despesas mostra o estado vazio", async ({ page }) => {
    await page.goto("/app?mes=2025-04");

    await expect(regiao(page, "Últimas despesas")).toContainText("Nenhuma despesa em abril.");
  });
});

testComLancamentos.describe("Despesas", () => {
  /** Uma linha por despesa: as linhas da tabela, sem o cabeçalho. */
  const linhas = (page: Page) =>
    page.getByRole("main").getByRole("row").filter({ hasNot: page.getByRole("columnheader") });

  async function abrir(page: Page, filtros = "") {
    await page.goto(`/app/despesas?mes=${MES}${filtros}`);
    await expect(page.getByText(/lançamentos? em /)).toBeVisible();
  }

  testComLancamentos("lista as despesas do mês e os indicadores", async ({ page }) => {
    await abrir(page);

    await expect(linhas(page)).toHaveCount(5);
    await expect(linhas(page).first()).toContainText("Pão de Açúcar");
    await expect(page.getByText(new RegExp(`5 lançamentos em março.*${TOTAL_DE_MARCO} no total`))).toBeVisible();
  });

  testComLancamentos("busca pelo nome sem acento e pelo valor", async ({ page }) => {
    await abrir(page);
    const busca = page.getByRole("searchbox", { name: "Buscar local ou valor" });

    await busca.fill("acucar");
    await expect(linhas(page)).toHaveCount(1);
    await expect(linhas(page)).toContainText("Pão de Açúcar");

    await busca.fill("23,40");
    await expect(linhas(page)).toHaveCount(1);
    await expect(linhas(page)).toContainText("Uber");
  });

  testComLancamentos("filtra por categoria e por forma de pagamento", async ({ page }) => {
    await abrir(page);

    const categorias = page.getByRole("group", { name: "Filtrar por categoria" });
    await expect(categorias.getByRole("button")).toHaveText([
      "Todos (5)",
      "Mercado (2)",
      "Saúde (1)",
      "Alimentação (1)",
      "Transporte (1)",
    ]);
    await categorias.getByRole("button", { name: /^Mercado/ }).click();
    await expect(linhas(page)).toHaveCount(2);

    await categorias.getByRole("button", { name: /^Todos/ }).click();
    // Espera a URL perder a categoria: duas mudanças de filtro seguidas, rápidas
    // demais, partem da mesma URL e a segunda desfaz a primeira.
    await expect(categorias.getByRole("button", { name: /^Todos/ })).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("combobox", { name: "Pagamento:" }).selectOption({ label: "Crédito" });
    await expect(linhas(page)).toHaveCount(2);
    await expect(linhas(page).filter({ hasText: "Nubank 4421" })).toHaveCount(2);
  });
});

testComLancamentos.describe("Relatórios", () => {
  testComLancamentos("mostra o total e a comparação com o mês anterior", async ({ page }) => {
    await page.goto(`/app/relatorios?mes=${MES}`);

    await expect(regiao(page, "Total gasto")).toContainText(TOTAL_DE_MARCO);
    await expect(regiao(page, "Total gasto")).toContainText("acima de fevereiro");
  });

  testComLancamentos("lista as categorias da maior para a menor", async ({ page }) => {
    await page.goto(`/app/relatorios?mes=${MES}`);

    const categorias = regiao(page, "Por categoria").getByRole("listitem");
    await expect(categorias).toContainText([
      /Mercado.*330,35/,
      /Saúde.*89,90/,
      /Alimentação.*54,90/,
      /Transporte.*23,40/,
    ]);
    await expect(categorias).toHaveCount(4);
  });
});

test.describe("conta sem lançamentos", () => {
  test("Início, Despesas e Relatórios mostram o estado vazio", async ({ page, contaLogada }) => {
    void contaLogada;
    await page.goto(`/app?mes=${MES}`);
    await expect(regiao(page, "Últimas despesas")).toContainText("Nenhuma despesa em março.");

    await page.goto(`/app/despesas?mes=${MES}`);
    await expect(page.getByText("Nenhuma despesa em março.")).toBeVisible();

    await page.goto(`/app/relatorios?mes=${MES}`);
    await expect(page.getByText("Nenhuma despesa em março.")).toBeVisible();
    await expect(regiao(page, "Total gasto")).toContainText("0,00");
  });
});
