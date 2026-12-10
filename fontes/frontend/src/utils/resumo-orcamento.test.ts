import { describe, expect, it } from "vitest";
import { alimentacao, despesa, HOJE, mercado } from "./dados-de-teste";
import { orcamentoPorCategoria, resumirOrcamento, usoDoLimite } from "./resumo-orcamento";

describe("usoDoLimite", () => {
  it.each([
    [79.4, "normal", 79],
    [79.5, "alerta", 80], // o alerta vale para o percentual que a tela mostra
    [100, "alerta", 100], // gastar exatamente o limite não é estourar
    [100.01, "estourado", 100], // um centavo a mais já é
  ])("gasto de %s em um limite de 100 fica %s", (gasto, situacao, percentual) => {
    expect(usoDoLimite(gasto, 100)).toMatchObject({ situacao, percentual });
  });

  it("calcula o restante sem erro de ponto flutuante", () => {
    expect(usoDoLimite(0.1 + 0.2, 0.3).restante).toBe(0);
    expect(usoDoLimite(100.1, 100).restante).toBe(-0.1);
  });
});

describe("resumirOrcamento", () => {
  const gastos = [despesa({ valor: 1000 })];

  it("no mês atual, sugere o limite diário sem contar hoje e prevê o fechamento", () => {
    const resumo = resumirOrcamento(gastos, 2000, "2026-03", HOJE);

    expect(resumo.diasRestantes).toBe(11);
    expect(resumo.limiteDiario).toBe(90.9); // 1000 / 11, arredondado para baixo
    expect(resumo.mediaDiaria).toBe(50); // 1000 / 20 dias
    expect(resumo.previsao).toBe(1550); // 50 x 31 dias
    expect(resumo.folgaPrevista).toBe(450);
  });

  it("com a meta estourada, não sugere limite diário", () => {
    const resumo = resumirOrcamento(gastos, 900, "2026-03", HOJE);

    expect(resumo.limiteDiario).toBeNull();
    expect(resumo.folgaPrevista).toBe(-650);
  });

  it("no último dia do mês, não sugere limite diário", () => {
    const ultimoDia = new Date("2026-03-31T12:00:00-03:00");

    expect(resumirOrcamento(gastos, 2000, "2026-03", ultimoDia).limiteDiario).toBeNull();
  });

  it("em mês passado, não tem limite diário nem previsão", () => {
    const resumo = resumirOrcamento(gastos, 2000, "2026-02", HOJE);

    expect(resumo).toMatchObject({ diasRestantes: null, limiteDiario: null, previsao: null, folgaPrevista: null });
  });

  it("sem meta global, mostra o gasto e não calcula o uso", () => {
    const resumo = resumirOrcamento(gastos, null, "2026-03", HOJE);

    expect(resumo).toMatchObject({ gasto: 1000, uso: null, limiteDiario: null, folgaPrevista: null });
  });
});

describe("orcamentoPorCategoria", () => {
  it("traz todas as categorias na ordem da API, mesmo sem gasto ou sem limite", () => {
    const categorias = [
      { ...alimentacao, padrao: true },
      { ...mercado, padrao: true },
    ];
    const linhas = orcamentoPorCategoria(
      categorias,
      [{ categoriaId: mercado.id, limite: 200 }],
      [despesa({ valor: 0.1 }), despesa({ valor: 0.2 })],
    );

    expect(linhas).toMatchObject([
      { categoria: alimentacao, gasto: 0.3, limite: null, uso: null },
      { categoria: mercado, gasto: 0, limite: 200, uso: { percentual: 0, situacao: "normal" } },
    ]);
  });
});
