import type { Categoria } from "../schemas/categoria";
import type { Orcamento } from "../schemas/orcamento";
import type { Transacao } from "../schemas/transacao";
import { chaveMes, diasNoMes } from "./formatters";
import { gastosPorCategoria, resumirMes } from "./resumo-despesas";

/**
 * Contas da tela de Orçamento (A5). Funções puras, sem React. As somas e
 * subtrações são feitas em centavos para não acumular erro de ponto flutuante.
 */

/** A partir deste percentual usado, o limite entra em alerta. */
export const PERCENTUAL_DE_ALERTA = 80;

export type Situacao = "normal" | "alerta" | "estourado";

const emCentavos = (valor: number) => Math.round(valor * 100);

export type UsoDoLimite = {
  /** Percentual usado, arredondado (pode passar de 100). */
  percentual: number;
  situacao: Situacao;
  /** Quanto ainda cabe no limite; negativo se estourou. */
  restante: number;
};

/**
 * O alerta usa o percentual arredondado, o mesmo que a tela mostra (79,7%
 * aparece como "80%"). Estourado é gastar mais que o limite, nem que seja um
 * centavo; gastar exatamente o limite ainda é alerta.
 */
export function usoDoLimite(gasto: number, limite: number): UsoDoLimite {
  const percentual = Math.round((gasto / limite) * 100);
  const restante = (emCentavos(limite) - emCentavos(gasto)) / 100;
  const situacao = restante < 0 ? "estourado" : percentual >= PERCENTUAL_DE_ALERTA ? "alerta" : "normal";
  return { percentual, situacao, restante };
}

export type ResumoDoOrcamento = {
  gasto: number;
  /** `null` sem meta global. */
  uso: UsoDoLimite | null;
  /** Dias depois de hoje até o fim do mês; `null` fora do mês atual. */
  diasRestantes: number | null;
  /** Quanto dá para gastar por dia nos dias restantes; `null` se não se aplica. */
  limiteDiario: number | null;
  mediaDiaria: number;
  /** Gasto no fim do mês se a média se mantiver; `null` fora do mês atual. */
  previsao: number | null;
  /** Meta menos previsão: positivo é economia, negativo é estouro previsto. `null` sem meta ou sem previsão. */
  folgaPrevista: number | null;
};

export function resumirOrcamento(
  transacoes: Transacao[],
  limite: number | null,
  mes: string,
  hoje = new Date(),
): ResumoDoOrcamento {
  const { total, mediaDiaria } = resumirMes(transacoes, mes, hoje);
  const uso = limite === null ? null : usoDoLimite(total, limite);
  const ehMesAtual = mes === chaveMes(hoje);
  const diasRestantes = ehMesAtual ? diasNoMes(mes) - hoje.getDate() : null;
  const previsao = ehMesAtual ? emCentavos(mediaDiaria * diasNoMes(mes)) / 100 : null;

  return {
    gasto: total,
    uso,
    diasRestantes,
    // Arredonda para baixo: gastar o sugerido todo dia não pode estourar o limite.
    limiteDiario:
      uso && uso.restante > 0 && diasRestantes ? Math.floor(emCentavos(uso.restante) / diasRestantes) / 100 : null,
    mediaDiaria,
    previsao,
    folgaPrevista:
      limite === null || previsao === null ? null : (emCentavos(limite) - emCentavos(previsao)) / 100,
  };
}

export type OrcamentoDaCategoria = {
  categoria: Pick<Categoria, "id" | "nome">;
  gasto: number;
  /** `null` se a categoria não tem limite no mês. */
  limite: number | null;
  uso: UsoDoLimite | null;
};

/**
 * Uma linha por categoria, na ordem da API, mesmo as sem gasto ou sem limite.
 * `gastosPorCategoria` sozinho só traz as que têm lançamento.
 */
export function orcamentoPorCategoria(
  categorias: Categoria[],
  limites: Orcamento["categorias"],
  transacoes: Transacao[],
): OrcamentoDaCategoria[] {
  const gastos = new Map(gastosPorCategoria(transacoes).map((g) => [g.categoria.id, emCentavos(g.total) / 100]));
  const tetos = new Map(limites.map((l) => [l.categoriaId, l.limite]));

  return categorias.map(({ id, nome }) => {
    const gasto = gastos.get(id) ?? 0;
    const limite = tetos.get(id) ?? null;
    return { categoria: { id, nome }, gasto, limite, uso: limite === null ? null : usoDoLimite(gasto, limite) };
  });
}
