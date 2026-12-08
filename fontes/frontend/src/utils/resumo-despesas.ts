import { formaPagamentoRotulo, type FormaPagamento, type Origem, type Transacao } from "../schemas/transacao";
import {
  chaveDia,
  chaveMes,
  diasNoMes,
  formatarDecimal,
  formatarDuracao,
  formatarNomeDoMes,
  formatarPercentual,
  parseData,
} from "./formatters";

/**
 * Contas feitas sobre a lista de lançamentos de um mês, usadas no Início (B3)
 * e em Despesas (B4). São funções puras, sem React, para facilitar os testes.
 * Só entram despesas: receitas (`tipo: "RECEITA"`) são ignoradas.
 */

/**
 * Quanto tempo leva, em média, para digitar uma despesa à mão. Base do "Tempo
 * poupado" da Visão geral: para cada lançamento por voz, conta a diferença
 * entre esse tempo e a duração do áudio. Estimativa provisória (ver TAREFAS.md).
 */
export const SEGUNDOS_POR_LANCAMENTO_MANUAL = 30;

export function somenteDespesas(transacoes: Transacao[]): Transacao[] {
  return transacoes.filter((t) => t.tipo === "DESPESA");
}

export function somarValores(transacoes: Transacao[]): number {
  // Soma em centavos para não acumular erro de ponto flutuante.
  return transacoes.reduce((soma, t) => soma + Math.round(t.valor * 100), 0) / 100;
}

/** Dias do mês já passados (mês atual) ou todos (meses anteriores). Base da média diária. */
export function diasDecorridos(mes: string, hoje = new Date()): number {
  if (mes === chaveMes(hoje)) return hoje.getDate();
  return diasNoMes(mes);
}

export type ResumoDoMes = {
  total: number;
  quantidade: number;
  porVoz: number;
  manuais: number;
  ticketMedio: number;
  mediaDiaria: number;
  maior: Transacao | null;
  tempoPoupadoSegundos: number;
};

export function resumirMes(transacoes: Transacao[], mes: string, hoje = new Date()): ResumoDoMes {
  const despesas = somenteDespesas(transacoes);
  const total = somarValores(despesas);
  const porVoz = despesas.filter((t) => t.origem === "AUDIO");
  const dias = diasDecorridos(mes, hoje);

  return {
    total,
    quantidade: despesas.length,
    porVoz: porVoz.length,
    manuais: despesas.length - porVoz.length,
    ticketMedio: despesas.length > 0 ? total / despesas.length : 0,
    mediaDiaria: dias > 0 ? total / dias : 0,
    maior: despesas.reduce<Transacao | null>((maior, t) => (!maior || t.valor > maior.valor ? t : maior), null),
    tempoPoupadoSegundos: porVoz.reduce(
      (soma, t) => soma + Math.max(0, SEGUNDOS_POR_LANCAMENTO_MANUAL - (t.duracaoAudioSegundos ?? 0)),
      0,
    ),
  };
}

/**
 * Despesas do mês anterior que entram na comparação com `mes`: todas, se `mes`
 * já terminou; se é o mês atual, só as até o mesmo dia de hoje, para não
 * comparar um mês pela metade com um mês inteiro.
 */
export function periodoComparavel(doMesAnterior: Transacao[], mes: string, hoje = new Date()): Transacao[] {
  const ehMesAtual = mes === chaveMes(hoje);
  return somenteDespesas(doMesAnterior).filter(
    (t) => !ehMesAtual || parseData(t.dataHora).getDate() <= hoje.getDate(),
  );
}

/**
 * Variação do gasto em relação ao mês anterior, como fração (`-0.12` = 12% a
 * menos). No mês atual, compara com o mês anterior até o mesmo dia, para não
 * comparar um mês pela metade com um mês inteiro. `null` se o mês anterior
 * não tem gastos no período.
 */
export function variacaoMensal(
  doMes: Transacao[],
  doMesAnterior: Transacao[],
  mes: string,
  hoje = new Date(),
): number | null {
  const totalAnterior = somarValores(periodoComparavel(doMesAnterior, mes, hoje));
  if (totalAnterior === 0) return null;
  return (somarValores(somenteDespesas(doMes)) - totalAnterior) / totalAnterior;
}

/** "12% menor que fevereiro" (KPI de Despesas). */
export function descreverVariacao(variacao: number, mesAnterior: string): string {
  const sentido = variacao < 0 ? "menor" : "maior";
  return `${formatarPercentual(Math.abs(variacao))} ${sentido} que ${formatarNomeDoMes(mesAnterior)}`;
}

const rotuloOrigem: Record<Origem, string> = {
  AUDIO: "Voz",
  TEXTO: "Texto",
  FOTO: "Foto",
  PDF: "PDF",
  MANUAL: "Manual",
};

/** Coluna "Origem" da tabela: "Voz · 0:06", "Manual", "Foto"... */
export function descreverOrigem(transacao: Transacao): string {
  const rotulo = rotuloOrigem[transacao.origem];
  if (transacao.origem === "AUDIO" && transacao.duracaoAudioSegundos !== null) {
    return `${rotulo} · ${formatarDuracao(transacao.duracaoAudioSegundos)}`;
  }
  return rotulo;
}

// `rotulo` no gráfico do Início, `inicial` no de Relatórios, `nome` para leitores de tela.
const DIAS_DA_SEMANA = [
  { rotulo: "Seg", inicial: "S", nome: "segunda" },
  { rotulo: "Ter", inicial: "T", nome: "terça" },
  { rotulo: "Qua", inicial: "Q", nome: "quarta" },
  { rotulo: "Qui", inicial: "Q", nome: "quinta" },
  { rotulo: "Sex", inicial: "S", nome: "sexta" },
  { rotulo: "Sáb", inicial: "S", nome: "sábado" },
  { rotulo: "Dom", inicial: "D", nome: "domingo" },
] as const;

export type GastoDoDiaDaSemana = { rotulo: string; inicial: string; nome: string; total: number };

/** Total gasto em cada dia da semana, de segunda a domingo (gráfico da Visão geral). */
export function gastosPorDiaDaSemana(transacoes: Transacao[]): GastoDoDiaDaSemana[] {
  const totais = DIAS_DA_SEMANA.map((dia) => ({ ...dia, total: 0 }));
  for (const t of somenteDespesas(transacoes)) {
    // `getDay()` começa no domingo (0); aqui a semana começa na segunda.
    const indice = (parseData(t.dataHora).getDay() + 6) % 7;
    totais[indice].total += t.valor;
  }
  return totais;
}

export type GastoDaCategoria = {
  categoria: Transacao["categoria"];
  total: number;
  quantidade: number;
};

/** Total e quantidade por categoria, da que mais gastou para a que menos gastou. */
export function gastosPorCategoria(transacoes: Transacao[]): GastoDaCategoria[] {
  const porId = new Map<number, GastoDaCategoria>();
  for (const t of somenteDespesas(transacoes)) {
    const atual = porId.get(t.categoria.id) ?? { categoria: t.categoria, total: 0, quantidade: 0 };
    atual.total += t.valor;
    atual.quantidade += 1;
    porId.set(t.categoria.id, atual);
  }
  return [...porId.values()].sort((a, b) => b.total - a.total);
}

export type GrupoDoDia = { chave: string; dataHora: string; total: number; itens: Transacao[] };

/** Agrupa por dia (no fuso local), mantendo a ordem da lista (a API manda da mais recente para a mais antiga). */
export function agruparPorDia(transacoes: Transacao[]): GrupoDoDia[] {
  const grupos = new Map<string, GrupoDoDia>();
  for (const t of transacoes) {
    const chave = chaveDia(t.dataHora);
    const grupo = grupos.get(chave) ?? { chave, dataHora: t.dataHora, total: 0, itens: [] };
    grupo.itens.push(t);
    grupos.set(chave, grupo);
  }
  return [...grupos.values()].map((grupo) => ({ ...grupo, total: somarValores(somenteDespesas(grupo.itens)) }));
}

export type FiltroLocal = {
  categoriaId?: number;
  formaPagamento?: FormaPagamento;
  busca?: string;
};

function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("pt-BR").trim();
}

/**
 * `true` se a busca casa com o estabelecimento (sem diferenciar acento nem
 * maiúscula) ou com o valor: "24,90", "24.90", "R$ 24" e "24" acham R$ 24,90,
 * e "1.842,60" acha R$ 1.842,60.
 */
export function casaComBusca(transacao: Transacao, busca: string): boolean {
  const termo = normalizar(busca);
  if (!termo) return true;
  if (normalizar(transacao.descricao).includes(termo)) return true;

  const semMoeda = termo.replace(/r\$/g, "").replace(/\s/g, "");
  // Com vírgula, o ponto é separador de milhar ("1.842,60"); sem vírgula, é o decimal ("24.90").
  const numero = semMoeda.includes(",") ? semMoeda.replace(/\./g, "") : semMoeda.replace(/\./g, ",");
  return /\d/.test(numero) && formatarDecimal(transacao.valor).includes(numero);
}

/** Filtros da tela de Despesas, aplicados sobre a lista do mês já carregada. */
export function filtrarTransacoes(transacoes: Transacao[], filtro: FiltroLocal): Transacao[] {
  return transacoes.filter(
    (t) =>
      (filtro.categoriaId === undefined || t.categoria.id === filtro.categoriaId) &&
      (filtro.formaPagamento === undefined || t.formaPagamento === filtro.formaPagamento) &&
      (!filtro.busca || casaComBusca(t, filtro.busca)),
  );
}

/** "1 lançamento", "9 lançamentos". */
export function contarLancamentos(quantidade: number): string {
  return `${quantidade} ${quantidade === 1 ? "lançamento" : "lançamentos"}`;
}

/** "Crédito", "Pix"... ou `null` quando a despesa não tem forma de pagamento. */
export function rotuloPagamento(transacao: Transacao): string | null {
  return transacao.formaPagamento ? formaPagamentoRotulo[transacao.formaPagamento] : null;
}
