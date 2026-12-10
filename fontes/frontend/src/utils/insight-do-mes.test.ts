import { describe, expect, it } from "vitest";
import type { Transacao } from "../schemas/transacao";
import { despesa, HOJE, mercado, transporte } from "./dados-de-teste";
import { gerarInsight } from "./insight-do-mes";

const emFevereiro = (campos: Partial<Transacao>) => despesa({ dataHora: "2026-02-10T12:00:00-03:00", ...campos });

const titulo = (doMes: Transacao[], doMesAnterior: Transacao[]) =>
  gerarInsight(doMes, doMesAnterior, "2026-03", HOJE)?.titulo;

const porVoz = (...duracoes: number[]) =>
  duracoes.map((duracaoAudioSegundos) => despesa({ origem: "AUDIO", duracaoAudioSegundos }));

const texto = (doMes: Transacao[], mes = "2026-03") => gerarInsight(doMes, [], mes, HOJE)?.texto;

describe("título do insight", () => {
  it("destaca a categoria que mais mudou em reais", () => {
    // Transporte caiu 50% (R$ 10); Alimentação caiu 8% (R$ 80).
    const atual = [despesa({ valor: 920 }), despesa({ valor: 10, categoria: transporte })];
    const anterior = [emFevereiro({ valor: 1000 }), emFevereiro({ valor: 20, categoria: transporte })];

    expect(titulo(atual, anterior)).toBe("Alimentação caiu 8%");
  });

  it("acima de 100%, diz que mais que dobrou", () => {
    expect(titulo([despesa({ valor: 300 })], [emFevereiro({ valor: 100 })])).toBe("Alimentação mais que dobrou");
  });

  it("ignora mudanças abaixo de 5% e mostra a maior fatia", () => {
    const atual = [despesa({ valor: 104 }), despesa({ valor: 52, categoria: mercado })];
    const anterior = [emFevereiro({ valor: 100 }), emFevereiro({ valor: 50, categoria: mercado })];

    expect(titulo(atual, anterior)).toBe("Alimentação foi 67% dos gastos");
  });

  it("categoria sem gasto no mês anterior não entra na comparação", () => {
    expect(titulo([despesa({ valor: 100 })], [])).toBe("Alimentação foi 100% dos gastos");
  });
});

describe("texto do insight", () => {
  it("sem despesa por voz, convida a falar", () => {
    expect(texto([despesa()])).toBe(
      "Nenhuma despesa registrada por voz este mês. Falar o valor e o local leva poucos segundos.",
    );
  });

  it.each([
    [[5], "Você registrou 1 despesa por voz este mês, em menos de 8 segundos."],
    [[12], "Você registrou 1 despesa por voz este mês."],
    [[5, 6], "Você registrou 2 despesas por voz este mês, todas em menos de 8 segundos."],
    [[5, 8], "Você registrou 2 despesas por voz este mês — uma delas em menos de 8 segundos."],
    [[5, 6, 9], "Você registrou 3 despesas por voz este mês — 2 delas em menos de 8 segundos."],
  ])("áudios de %j segundos", (duracoes, esperado) => {
    expect(texto(porVoz(...duracoes))).toBe(esperado);
  });

  it("em outro mês, diz o nome dele", () => {
    expect(texto(porVoz(5), "2026-02")).toContain("em fevereiro");
  });
});

it("mês sem despesas não tem insight", () => {
  expect(gerarInsight([despesa({ tipo: "RECEITA" })], [], "2026-03", HOJE)).toBeNull();
});
