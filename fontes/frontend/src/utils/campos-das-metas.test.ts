import { describe, expect, it } from "vitest";
import { camposDasMetas, errosNosCampos, lerMetas } from "./campos-das-metas";

it("preenche os campos com as metas salvas, e deixa vazio o que não tem limite", () => {
  expect(camposDasMetas({ limite: 3000, categorias: [{ categoriaId: 2, limite: 450.5 }] })).toEqual({
    global: "3000,00",
    "2": "450,50",
  });
  expect(camposDasMetas({ limite: null, categorias: [] })).toEqual({});
});

describe("lerMetas", () => {
  it("campo vazio fica sem limite", () => {
    expect(lerMetas({ global: "  ", "2": "1.234,56" }, [1, 2])).toEqual({
      ok: true,
      metas: { limite: null, categorias: [{ categoriaId: 2, limite: 1234.56 }] },
    });
  });

  it("aponta o erro no campo certo", () => {
    expect(lerMetas({ global: "0", "1": "100", "2": "muito" }, [1, 2])).toEqual({
      ok: false,
      erros: { global: "O valor precisa ser maior que zero.", "2": "Informe um valor válido." },
    });
  });
});

it("leva o erro do servidor, que vem pela posição, para o campo da categoria", () => {
  const enviado = { limite: 10, categorias: [{ categoriaId: 5, limite: 1 }, { categoriaId: 9, limite: 2 }] };

  expect(errosNosCampos({ limite: "Alto demais.", "categorias.1.limite": "Inválido." }, enviado)).toEqual({
    global: "Alto demais.",
    "9": "Inválido.",
  });
});
