import { describe, expect, it } from "vitest";
import { HOJE } from "./dados-de-teste";
import {
  chaveMes,
  diasNoMes,
  ehChaveMes,
  formatarDataExtenso,
  formatarDataHoraRelativa,
  formatarDuracao,
  formatarDuracaoExtenso,
  formatarMesAno,
  formatarMoeda,
  formatarNomeDoMes,
  parseData,
  somarMeses,
} from "./formatters";

// O `Intl` separa "R$" do número com um espaço não separável.
const semEspacoEspecial = (texto: string) => texto.replace(/\u00a0/g, " ");

it("formata dinheiro com e sem centavos", () => {
  expect(semEspacoEspecial(formatarMoeda(1842.6))).toBe("R$ 1.842,60");
  expect(semEspacoEspecial(formatarMoeda(3000, { centavos: false }))).toBe("R$ 3.000");
});

describe("datas", () => {
  it("data sem hora não volta um dia no fuso do Brasil", () => {
    expect(parseData("2025-03-13").getDate()).toBe(13);
  });

  it("escreve como no design", () => {
    expect(formatarDataExtenso("2025-03-13")).toBe("Quinta, 13 de março");
    expect(formatarMesAno("2025-03")).toBe("Março de 2025");
    expect(formatarMesAno("2025-03", { compacto: true })).toBe("Março 2025");
    expect(formatarNomeDoMes("2025-02", { curto: true })).toBe("fev");
  });

  it.each([
    ["2026-03-20T08:12:00-03:00", "Hoje, 08:12"],
    ["2026-03-19T19:02:00-03:00", "Ontem, 19:02"],
    ["2026-03-11T17:15:00-03:00", "11 mar, 17:15"],
  ])("%s aparece como %s", (data, esperado) => {
    expect(formatarDataHoraRelativa(data, HOJE)).toBe(esperado);
  });
});

describe("meses", () => {
  it("atravessa a virada do ano", () => {
    expect(somarMeses("2025-01", -1)).toBe("2024-12");
    expect(somarMeses("2025-12", 1)).toBe("2026-01");
  });

  it("conhece o tamanho de cada mês", () => {
    expect(diasNoMes("2025-02")).toBe(28);
    expect(diasNoMes("2024-02")).toBe(29);
  });

  it("a chave do mês segue o fuso do aparelho", () => {
    expect(chaveMes("2026-04-01T01:00:00Z")).toBe("2026-03");
  });

  it.each(["2025-13", "2025-00", "2025-3", "março", "", null])("recusa %j vindo da URL", (valor) => {
    expect(ehChaveMes(valor)).toBe(false);
  });
});

it("formata durações", () => {
  expect(formatarDuracao(95)).toBe("1:35");
  expect(formatarDuracaoExtenso(45)).toBe("45s");
  expect(formatarDuracaoExtenso(220)).toBe("3m 40s");
  expect(formatarDuracaoExtenso(120)).toBe("2m");
});
