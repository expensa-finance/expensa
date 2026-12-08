import type { Transacao } from "../schemas/transacao";
import { chaveMes, formatarNomeDoMes, formatarPercentual } from "./formatters";
import { gastosPorCategoria, periodoComparavel, somarValores, somenteDespesas } from "./resumo-despesas";

/**
 * Cartão "insight" de Relatórios (B5): uma frase sobre o mês, montada no
 * navegador a partir das despesas. Funções puras, sem React.
 *
 * - Título: a categoria que mais mudou em reais em relação ao mês anterior
 *   ("Alimentação caiu 8%", "Mercado mais que dobrou"). Sem comparação
 *   possível, a categoria com mais gastos ("Alimentação foi 38% dos gastos").
 * - Texto: quantas despesas foram registradas por voz e quantas levaram menos
 *   de `SEGUNDOS_DE_REGISTRO_RAPIDO` segundos de áudio.
 */

/** Áudios abaixo disso contam como registro rápido no texto do insight. */
export const SEGUNDOS_DE_REGISTRO_RAPIDO = 8;

/** Mudanças menores que isso (5%) não viram título: seriam ruído. */
const VARIACAO_MINIMA = 0.05;

export type Insight = { titulo: string; texto: string };

type Mudanca = { nome: string; atual: number; anterior: number };

/** `null` quando o mês não tem despesas: não há o que destacar. */
export function gerarInsight(
  doMes: Transacao[],
  doMesAnterior: Transacao[],
  mes: string,
  hoje = new Date(),
): Insight | null {
  const despesas = somenteDespesas(doMes);
  if (despesas.length === 0) return null;
  return {
    titulo: tituloDoInsight(despesas, doMesAnterior, mes, hoje),
    texto: textoDoInsight(despesas, mes, hoje),
  };
}

function tituloDoInsight(despesas: Transacao[], doMesAnterior: Transacao[], mes: string, hoje: Date): string {
  const atuais = gastosPorCategoria(despesas);
  const mudancas = new Map<number, Mudanca>();
  for (const { categoria, total } of atuais) mudancas.set(categoria.id, { nome: categoria.nome, atual: total, anterior: 0 });
  for (const { categoria, total } of gastosPorCategoria(periodoComparavel(doMesAnterior, mes, hoje))) {
    const atual = mudancas.get(categoria.id);
    mudancas.set(categoria.id, { nome: categoria.nome, atual: atual?.atual ?? 0, anterior: total });
  }

  // Só compara categorias que já tinham gastos antes: "subiu ∞%" não informa nada.
  const destaque = [...mudancas.values()]
    .filter((m) => m.anterior > 0 && Math.abs(m.atual - m.anterior) / m.anterior >= VARIACAO_MINIMA)
    .sort((a, b) => Math.abs(b.atual - b.anterior) - Math.abs(a.atual - a.anterior))[0];

  if (destaque) {
    const variacao = (destaque.atual - destaque.anterior) / destaque.anterior;
    // "subiu 746%" assusta mais do que informa, ainda mais no começo do mês, com pouca base.
    if (variacao >= 1) return `${destaque.nome} mais que dobrou`;
    return `${destaque.nome} ${variacao < 0 ? "caiu" : "subiu"} ${formatarPercentual(Math.abs(variacao))}`;
  }

  const maior = atuais[0];
  return `${maior.categoria.nome} foi ${formatarPercentual(maior.total / somarValores(despesas))} dos gastos`;
}

function textoDoInsight(despesas: Transacao[], mes: string, hoje: Date): string {
  const periodo = mes === chaveMes(hoje) ? "este mês" : `em ${formatarNomeDoMes(mes)}`;
  const porVoz = despesas.filter((t) => t.origem === "AUDIO");
  if (porVoz.length === 0) {
    return `Nenhuma despesa registrada por voz ${periodo}. Falar o valor e o local leva poucos segundos.`;
  }

  const rapidas = porVoz.filter(
    (t) => t.duracaoAudioSegundos !== null && t.duracaoAudioSegundos < SEGUNDOS_DE_REGISTRO_RAPIDO,
  ).length;
  const registradas = `Você registrou ${porVoz.length} ${porVoz.length === 1 ? "despesa" : "despesas"} por voz ${periodo}`;
  const limite = `em menos de ${SEGUNDOS_DE_REGISTRO_RAPIDO} segundos`;

  if (rapidas === 0) return `${registradas}.`;
  if (porVoz.length === 1) return `${registradas}, ${limite}.`;
  if (rapidas === porVoz.length) return `${registradas}, todas ${limite}.`;
  return `${registradas} — ${rapidas === 1 ? "uma" : rapidas} delas ${limite}.`;
}
