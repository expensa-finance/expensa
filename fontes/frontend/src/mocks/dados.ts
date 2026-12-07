import type { Categoria } from "../schemas/categoria";
import type { Orcamento } from "../schemas/orcamento";
import type { FormaPagamento, Origem, Transacao } from "../schemas/transacao";
import type { Usuario } from "../schemas/usuario";
import { chaveMes, somarMeses } from "../utils/formatters";

/**
 * Dados de exemplo do design (frames Home, Despesas e App Web · Despesas).
 * As datas são relativas a hoje, para "Hoje" e "Ontem" aparecerem nas telas.
 */

/** Senha aceita pelo mock de login, para qualquer e-mail. */
export const SENHA_MOCK = "expensa123";

export const usuarioMock: Usuario = {
  id: 1,
  nome: "Marina Costa",
  email: "marina@exemplo.com",
  role: "USUARIO",
  plano: "FREE",
};

export const categoriasMock: Categoria[] = [
  { id: 1, nome: "Alimentação", padrao: true },
  { id: 2, nome: "Mercado", padrao: true },
  { id: 3, nome: "Transporte", padrao: true },
  { id: 4, nome: "Casa", padrao: true },
  { id: 5, nome: "Saúde", padrao: true },
  { id: 6, nome: "Outros", padrao: true },
];

export function categoriaPorId(id: number) {
  const categoria = categoriasMock.find((c) => c.id === id);
  return categoria ? { id: categoria.id, nome: categoria.nome } : null;
}

/** ISO com o horário local de `diasAtras` dias atrás. */
export function dataHoraRelativa(diasAtras: number, horas: number, minutos: number): string {
  const data = new Date();
  data.setDate(data.getDate() - diasAtras);
  data.setHours(horas, minutos, 0, 0);
  return data.toISOString();
}

type Linha = [
  descricao: string,
  categoriaId: number,
  valor: number,
  forma: FormaPagamento,
  conta: string | null,
  /** Segundos de áudio; `null` = lançamento manual. */
  voz: number | null,
  diasAtras: number,
  horario: `${number}:${number}`,
];

const NUBANK = "Nubank 4421";

// 23 lançamentos recentes, como no design ("23 lançamentos em março · 14 por voz · 9 manuais").
const linhas: Linha[] = [
  ["Padaria Santa Efigênia", 1, 24.9, "CREDITO", NUBANK, 6, 0, "8:12"],
  ["Uber", 3, 18.75, "DEBITO", "Nubank", 5, 0, "7:40"],
  ["Mercado Bom Preço", 2, 214.36, "CREDITO", NUBANK, 7, 1, "19:02"],
  ["Cantina do Nicola", 1, 68, "CREDITO", NUBANK, null, 1, "13:20"],
  ["Posto Ipiranga", 3, 150, "PIX", null, 8, 2, "17:15"],
  ["Drogaria São Paulo", 5, 49.2, "DEBITO", "Nubank", 6, 3, "11:05"],
  ["Enel Energia", 4, 189.4, "PIX", null, null, 4, "9:30"],
  ["Café do Largo", 1, 32, "CREDITO", NUBANK, 5, 5, "16:45"],
  ["Pão de Açúcar", 2, 96.4, "CREDITO", NUBANK, 9, 6, "18:30"],
  ["Restaurante Mocotó", 1, 142.5, "CREDITO", NUBANK, null, 6, "20:10"],
  ["Uber", 3, 24.3, "DEBITO", "Nubank", 4, 7, "8:05"],
  ["iFood", 1, 89.9, "CREDITO", NUBANK, null, 7, "21:15"],
  ["Sabesp", 4, 90, "PIX", null, null, 8, "10:00"],
  ["Hortifruti", 2, 45.3, "DEBITO", "Nubank", 6, 9, "17:40"],
  ["Posto Shell", 3, 140, "CREDITO", NUBANK, 7, 10, "12:20"],
  ["Padaria Santa Efigênia", 1, 18.4, "DINHEIRO", null, 5, 10, "7:55"],
  ["Mercado Bom Preço", 2, 87.14, "CREDITO", NUBANK, null, 11, "19:30"],
  ["99", 3, 16.85, "PIX", null, 4, 12, "23:10"],
  ["Pizzaria Bráz", 1, 156, "CREDITO", NUBANK, null, 13, "20:45"],
  ["Estacionamento Centro", 3, 37, "DEBITO", "Nubank", 6, 14, "14:00"],
  ["Café do Largo", 1, 27.5, "PIX", null, 5, 15, "9:20"],
  ["Atacadão", 2, 35, "DEBITO", "Nubank", null, 16, "11:30"],
  ["Restaurante Coco Bambu", 1, 138.9, "CREDITO", NUBANK, 8, 17, "13:00"],
];

/**
 * Histórico: os mesmos lançamentos repetidos a cada 18 dias, com valores um
 * pouco diferentes, para os meses anteriores terem dados (comparação "vs. mês
 * anterior" do Início e filtro de mês das Despesas).
 */
const REPETICOES_HISTORICO = 3;
const INTERVALO_HISTORICO_DIAS = 18;

export function criarTransacoesMock(): Transacao[] {
  const resultado: Transacao[] = [];
  for (let rodada = 0; rodada <= REPETICOES_HISTORICO; rodada++) {
    linhas.forEach(([descricao, categoriaId, valor, forma, conta, voz, dias, horario], i) => {
      const [h, m] = horario.split(":").map(Number);
      const origem: Origem = voz === null ? "MANUAL" : "AUDIO";
      // Variação de -10% a +10%, fixa para cada linha e rodada.
      const fator = rodada === 0 ? 1 : 1 + (((i * 7 + rodada * 3) % 9) - 4) / 40;
      resultado.push({
        id: resultado.length + 1,
        tipo: "DESPESA",
        valor: Math.round(valor * fator * 100) / 100,
        descricao,
        categoria: categoriaPorId(categoriaId)!,
        formaPagamento: forma,
        conta,
        dataHora: dataHoraRelativa(dias + rodada * INTERVALO_HISTORICO_DIAS, h, m),
        origem,
        duracaoAudioSegundos: voz,
      });
    });
  }
  return resultado;
}

/** Metas do design (frame "App Web · Orçamento"): global de R$ 3.000 e um limite por categoria. */
const METAS_DO_DESIGN: Omit<Orcamento, "mes"> = {
  limite: 3000,
  categorias: [
    { categoriaId: 1, limite: 900 },
    { categoriaId: 2, limite: 600 },
    { categoriaId: 3, limite: 550 },
    { categoriaId: 4, limite: 600 },
    { categoriaId: 5, limite: 200 },
    { categoriaId: 6, limite: 150 },
  ],
};

/** O mês atual e os dois anteriores começam com metas; os demais, sem, para ver o estado vazio. */
const MESES_COM_METAS = 3;

export function criarOrcamentosMock(): Map<string, Orcamento> {
  const atual = chaveMes(new Date());
  return new Map(
    Array.from({ length: MESES_COM_METAS }, (_, i) => {
      const mes = somarMeses(atual, -i);
      return [mes, { mes, ...METAS_DO_DESIGN }];
    }),
  );
}
