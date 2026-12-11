import { describe, expect, it } from "vitest";
import { campoParaDataHora, dataHoraParaCampo, lerIdDaUrl, lerValor, mascararValor } from "./entrada-de-formulario";

describe("lerValor", () => {
  it.each([
    ["42,90", 42.9],
    ["42.90", 42.9],
    ["R$ 1.234,56", 1234.56],
    ["150", 150],
    ["1.234", 1234], // sem vírgula, três casas depois do ponto é milhar
  ])("lê %s", (texto, esperado) => {
    expect(lerValor(texto)).toBe(esperado);
  });

  it.each(["", "abc", "-5", "1,234", "12,3,4"])("recusa %j", (texto) => {
    expect(lerValor(texto)).toBeUndefined();
  });
});

describe("mascararValor", () => {
  it.each([
    ["4", "0,04"],
    ["42", "0,42"],
    ["4290", "42,90"],
    ["1000000", "10.000,00"],
    ["100000000", "1.000.000,00"],
    ["1842,60", "1.842,60"], // valor inicial vindo de formatarDecimal
    ["R$ 1.842,60", "1.842,60"], // colado já formatado
    ["42,9", "4,29"], // apagou o último dígito
    ["0,004", "0,04"],
    ["9999999999999", "9.999.999.999,99"], // passou do máximo: ignora o dígito a mais
  ])("%s → %s", (texto, esperado) => {
    expect(mascararValor(texto)).toBe(esperado);
  });

  it.each(["", "0", "0,00", "abc"])("%j fica vazio", (texto) => {
    expect(mascararValor(texto)).toBe("");
  });

  it("o texto mascarado volta como número", () => {
    expect(lerValor(mascararValor("100000000"))).toBe(1_000_000);
  });
});

describe("data e hora do formulário", () => {
  it("vai para o campo e volta no fuso do aparelho", () => {
    expect(dataHoraParaCampo("2026-03-13T12:41:00Z")).toBe("2026-03-13T09:41");
    expect(campoParaDataHora("2026-03-13T09:41")).toBe("2026-03-13T12:41:00.000Z");
  });

  it.each(["", "ontem"])("campo %j não vira data", (campo) => {
    expect(campoParaDataHora(campo)).toBeUndefined();
  });
});

describe("lerIdDaUrl", () => {
  it("aceita inteiro positivo", () => {
    expect(lerIdDaUrl("12")).toBe(12);
  });

  it.each([null, "", "0", "-1", "1.5", "1e3", "12/confirmar", "../me"])("recusa %j", (texto) => {
    expect(lerIdDaUrl(texto)).toBeUndefined();
  });
});
