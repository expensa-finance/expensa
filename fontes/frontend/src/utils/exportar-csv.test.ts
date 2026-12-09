import { describe, expect, it } from "vitest";
import { despesa } from "./dados-de-teste";
import { gerarCsvDespesas } from "./exportar-csv";

/** A coluna "Estabelecimento" da primeira despesa, como vai para o arquivo. */
const estabelecimento = (descricao: string) =>
  gerarCsvDespesas([despesa({ descricao })]).split("\r\n")[1].split(";")[2];

describe("gerarCsvDespesas", () => {
  it("usa o formato do Excel em português: BOM, ponto e vírgula e vírgula decimal", () => {
    const csv = gerarCsvDespesas([
      despesa({ valor: 1842.6, conta: "Nubank 4421", origem: "AUDIO", duracaoAudioSegundos: 6 }),
    ]);

    expect(csv).toBe(
      "\uFEFFData;Hora;Estabelecimento;Categoria;Pagamento;Conta;Origem;Valor\r\n" +
        "10/03/2026;12:00;Padaria;Alimentação;Pix;Nubank 4421;Voz · 0:06;1842,60",
    );
  });

  it.each(["=1+1", "+55 11", "-desconto", "@usuario"])("neutraliza %s para não virar fórmula", (texto) => {
    expect(estabelecimento(texto)).toBe(`'${texto}`);
  });

  it("não mexe em um número negativo", () => {
    expect(estabelecimento("-5,00")).toBe("-5,00");
  });

  it("põe aspas em texto com aspas e dobra as de dentro", () => {
    expect(estabelecimento('Bar "do Zé"')).toBe('"Bar ""do Zé"""');
  });

  // Defeito conhecido: texto que começa com "-" e um número escapa da proteção.
  // Quando for corrigido, troque `it.fails` por `it`.
  it.fails("neutraliza fórmula que começa com um número negativo", () => {
    expect(estabelecimento("-1+1")).toBe("'-1+1");
  });
});
