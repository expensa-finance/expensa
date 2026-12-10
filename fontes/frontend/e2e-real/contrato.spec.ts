import { ApiDoUsuario, lerJson, lerProblema } from "./api";
import { MES } from "./dados";
import { contextoDeApiLimpo, expect, test, testComLancamentos } from "./fixtures";
import { orcamentoSchema } from "../src/schemas/orcamento";
import { transacaoSchema } from "../src/schemas/transacao";

// O contrato entre o front e a API, sem tela: cada resposta passa pelo schema
// Zod do front (em `api.ts`). As telas ficam em `leitura.spec.ts` e `orcamento.spec.ts`.

test.describe("sem sessão", () => {
  for (const rota of ["/api/me", "/api/categorias", `/api/transacoes?mes=${MES}`, `/api/orcamento?mes=${MES}`]) {
    test(`${rota} responde 401`, async ({ playwright, baseURL }) => {
      const request = await contextoDeApiLimpo(playwright, baseURL);
      try {
        await lerProblema(await request.get(rota), 401);
      } finally {
        await request.dispose();
      }
    });
  }
});

test("categorias: as seis padrão", async ({ contaLogada: { api } }) => {
  const categorias = await api.categorias();

  expect(categorias.map((c) => c.nome)).toEqual(["Alimentação", "Mercado", "Transporte", "Casa", "Saúde", "Outros"]);
  expect(categorias.every((c) => c.padrao)).toBe(true);
});

testComLancamentos.describe("transações", () => {
  testComLancamentos("do mês, da mais recente para a mais antiga, com offset e chaves nulas", async ({ page }) => {
    const lista = await new ApiDoUsuario(page.request).transacoes(MES);

    expect(lista.map((t) => t.descricao)).toEqual([
      "Pão de Açúcar",
      "Drogaria São Paulo",
      "Uber",
      "Mercado Bom Preço",
      "Restaurante Sabor de Casa",
    ]);
    // 23h30 do dia 31 em Brasília (1º de abril em UTC) continua em março, no fuso de Brasília.
    expect(lista[0].dataHora).toBe("2025-03-31T23:30:00-03:00");
    expect(lista[0]).toMatchObject({ valor: 120, formaPagamento: "DEBITO", conta: null, origem: "TEXTO" });
    expect(lista[0].duracaoAudioSegundos).toBeNull();
    expect(lista[2]).toMatchObject({ valor: 23.4, conta: "Nubank 4421", categoria: { nome: "Transporte" } });
  });

  testComLancamentos("o mês vizinho não leva o lançamento da virada", async ({ page }) => {
    expect(await new ApiDoUsuario(page.request).transacoes("2025-04")).toEqual([]);
  });

  testComLancamentos("dinheiro sai com duas casas, como número", async ({ page }) => {
    const texto = await (await page.request.get("/api/transacoes", { params: { mes: MES } })).text();

    expect(texto).toContain('"valor":120.00');
    expect(texto).toContain('"valor":23.40');
  });

  testComLancamentos("uma só, pelo id, igual à da lista", async ({ page, contaComLancamentos }) => {
    const [primeira] = contaComLancamentos.deMarco;

    const lida = await lerJson(await page.request.get(`/api/transacoes/${primeira.id}`), 200, transacaoSchema);

    expect(lida).toEqual(primeira);
  });

  testComLancamentos("de outra pessoa responde 404, como se não existisse", async ({ contaComLancamentos, outraPessoa }) => {
    const [primeira] = contaComLancamentos.deMarco;

    await lerProblema(await outraPessoa.get(`/api/transacoes/${primeira.id}`), 404);
    expect(await outraPessoa.transacoes(MES)).toEqual([]);
  });
});

test("transações: mês inválido responde 400 com o erro no campo", async ({ contaLogada: { api } }) => {
  const problema = await lerProblema(await api.get("/api/transacoes", { mes: "2025-13" }), 400);

  expect(problema.erros).toHaveProperty("mes");
});

test.describe("orçamento", () => {
  test("mês sem metas: limite nulo e lista vazia", async ({ contaLogada: { api } }) => {
    const orcamento = await lerJson(await api.get("/api/orcamento", { mes: MES }), 200, orcamentoSchema);

    expect(orcamento).toEqual({ mes: MES, limite: null, categorias: [] });
  });

  test("salva, relê igual e limite nulo apaga só a meta global", async ({ contaLogada: { api } }) => {
    const [alimentacao, mercado] = await api.categorias();

    const salvo = await api.salvarOrcamento(MES, {
      limite: 2000,
      categorias: [
        { categoriaId: mercado.id, limite: 600.5 },
        { categoriaId: alimentacao.id, limite: 400 },
      ],
    });
    const relido = await lerJson(await api.get("/api/orcamento", { mes: MES }), 200, orcamentoSchema);

    expect(salvo).toEqual(relido);
    expect(relido.limite).toBe(2000);
    expect(relido.categorias).toEqual([
      { categoriaId: alimentacao.id, limite: 400 },
      { categoriaId: mercado.id, limite: 600.5 },
    ]);

    const semGlobal = await api.salvarOrcamento(MES, { limite: null, categorias: relido.categorias });
    expect(semGlobal.limite).toBeNull();
    expect(semGlobal.categorias).toHaveLength(2);
  });

  test("as metas de um mês não passam para o outro", async ({ contaLogada: { api } }) => {
    await api.salvarOrcamento(MES, { limite: 2000, categorias: [] });

    const abril = await lerJson(await api.get("/api/orcamento", { mes: "2025-04" }), 200, orcamentoSchema);

    expect(abril.limite).toBeNull();
  });

  test("valor inválido responde 400 com o caminho do campo como o Zod", async ({ contaLogada: { api } }) => {
    const [, mercado] = await api.categorias();

    const problema = await lerProblema(
      await api.put("/api/orcamento", { limite: -1, categorias: [{ categoriaId: mercado.id, limite: 0 }] }, { mes: MES }),
      400,
    );

    expect(problema.erros).toMatchObject({
      limite: "O valor precisa ser maior que zero.",
      "categorias.0.limite": "O valor precisa ser maior que zero.",
    });
  });

  test("categoria que não existe responde 400 no campo da categoria", async ({ contaLogada: { api } }) => {
    const problema = await lerProblema(
      await api.put("/api/orcamento", { limite: 100, categorias: [{ categoriaId: 999_999, limite: 10 }] }, { mes: MES }),
      400,
    );

    expect(problema.erros).toEqual({ "categorias.0.categoriaId": "Categoria não encontrada." });
  });

  test("as metas são de cada pessoa", async ({ contaLogada: { api }, outraPessoa }) => {
    await api.salvarOrcamento(MES, { limite: 2000, categorias: [] });

    const daOutra = await lerJson(await outraPessoa.get("/api/orcamento", { mes: MES }), 200, orcamentoSchema);

    expect(daOutra.limite).toBeNull();
  });
});
