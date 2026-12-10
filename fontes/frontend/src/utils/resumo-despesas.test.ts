import { describe, expect, it } from "vitest";
import { alimentacao, despesa, HOJE, mercado } from "./dados-de-teste";
import {
  agruparPorDia,
  casaComBusca,
  filtrarTransacoes,
  gastosPorCategoria,
  gastosPorDiaDaSemana,
  resumirMes,
  somarValores,
  variacaoMensal,
} from "./resumo-despesas";

describe("resumirMes", () => {
  it("ignora receitas e conta o tempo poupado pelas despesas por voz", () => {
    const resumo = resumirMes(
      [
        despesa({ valor: 30, origem: "AUDIO", duracaoAudioSegundos: 6 }),
        despesa({ valor: 70, origem: "AUDIO", duracaoAudioSegundos: 45 }), // mais lento que digitar: soma zero
        despesa({ valor: 100 }),
        despesa({ valor: 5000, tipo: "RECEITA" }),
      ],
      "2026-03",
      HOJE,
    );

    expect(resumo).toMatchObject({
      total: 200,
      quantidade: 3,
      porVoz: 2,
      manuais: 1,
      mediaDiaria: 10, // 200 / 20 dias
      tempoPoupadoSegundos: 24,
    });
    expect(resumo.maior?.valor).toBe(100);
  });

  it("em mês passado, a média usa todos os dias do mês", () => {
    expect(resumirMes([despesa({ valor: 280 })], "2026-02", HOJE).mediaDiaria).toBe(10);
  });

  it("mês sem despesas não divide por zero", () => {
    expect(resumirMes([], "2026-03", HOJE)).toMatchObject({ total: 0, ticketMedio: 0, maior: null });
  });
});

it("soma em centavos", () => {
  expect(somarValores([despesa({ valor: 0.1 }), despesa({ valor: 0.2 })])).toBe(0.3);
});

describe("variacaoMensal", () => {
  const doMes = [despesa({ valor: 88 })];
  const doMesAnterior = [
    despesa({ valor: 100, dataHora: "2026-02-20T23:00:00-03:00" }),
    despesa({ valor: 100, dataHora: "2026-02-21T10:00:00-03:00" }),
  ];

  it("no mês atual, compara com o mês anterior até o mesmo dia", () => {
    expect(variacaoMensal(doMes, doMesAnterior, "2026-03", HOJE)).toBeCloseTo(-0.12);
  });

  it("em mês já encerrado, compara com o mês anterior inteiro", () => {
    const abril = new Date("2026-04-05T12:00:00-03:00");

    expect(variacaoMensal(doMes, doMesAnterior, "2026-03", abril)).toBeCloseTo(-0.56);
  });

  it("sem gasto no período anterior, não há comparação", () => {
    expect(variacaoMensal(doMes, [], "2026-03", HOJE)).toBeNull();
  });
});

describe("agrupamentos", () => {
  it("a semana começa na segunda", () => {
    const dias = gastosPorDiaDaSemana([
      despesa({ valor: 5, dataHora: "2026-03-16T12:00:00-03:00" }), // segunda
      despesa({ valor: 7, dataHora: "2026-03-15T12:00:00-03:00" }), // domingo
    ]);

    expect(dias.map((d) => d.total)).toEqual([5, 0, 0, 0, 0, 0, 7]);
  });

  it("ordena as categorias da que mais gastou para a que menos gastou", () => {
    const linhas = gastosPorCategoria([despesa({ valor: 10 }), despesa({ valor: 50, categoria: mercado })]);

    expect(linhas.map((l) => l.categoria)).toEqual([mercado, alimentacao]);
  });

  it("agrupa pelo dia no fuso do aparelho", () => {
    // 01:00 em UTC do dia 11 ainda é dia 10 no Brasil.
    const grupos = agruparPorDia([despesa({ dataHora: "2026-03-11T01:00:00Z" }), despesa()]);

    expect(grupos).toMatchObject([{ chave: "2026-03-10", total: 20 }]);
  });
});

describe("busca e filtros", () => {
  it.each(["24,90", "24.90", "R$ 24", "24"])("%s acha uma despesa de R$ 24,90", (busca) => {
    expect(casaComBusca(despesa({ valor: 24.9 }), busca)).toBe(true);
  });

  it("acha valor com separador de milhar", () => {
    expect(casaComBusca(despesa({ valor: 1842.6 }), "1.842,60")).toBe(true);
  });

  it("acha o estabelecimento sem diferenciar acento nem maiúscula", () => {
    expect(casaComBusca(despesa({ descricao: "Pão de Açúcar" }), "pao de acucar")).toBe(true);
    expect(casaComBusca(despesa({ descricao: "Pão de Açúcar" }), "uber")).toBe(false);
  });

  it("combina categoria, forma de pagamento e busca", () => {
    const procurada = despesa({ categoria: mercado, formaPagamento: "CREDITO", descricao: "Feira" });
    const lista = [procurada, despesa({ categoria: mercado, descricao: "Feira" }), despesa({ descricao: "Feira" })];

    expect(filtrarTransacoes(lista, { categoriaId: mercado.id, formaPagamento: "CREDITO", busca: "fei" })).toEqual([
      procurada,
    ]);
  });
});
