import { somarMeses } from "../utils/formatters";
import { gerarInsight } from "../utils/insight-do-mes";
import {
  gastosPorCategoria,
  gastosPorDiaDaSemana,
  resumirMes,
  somenteDespesas,
  variacaoMensal,
} from "../utils/resumo-despesas";
import { useMesSelecionado } from "./use-mes-selecionado";
import { useTransacoesQuery } from "./use-transacoes-query";

/** Tudo o que a tela de Relatórios precisa, repassado às duas versões (celular e web). */
export function useDadosDeRelatorios() {
  const { mes, definirMes, ehMesAtual } = useMesSelecionado();
  const mesAnterior = somarMeses(mes, -1);
  const doMes = useTransacoesQuery({ mes });
  const doMesAnterior = useTransacoesQuery({ mes: mesAnterior });

  const despesas = somenteDespesas(doMes.data ?? []);
  return {
    mes,
    definirMes,
    ehMesAtual,
    mesAnterior,
    despesas,
    resumo: resumirMes(despesas, mes),
    porDia: gastosPorDiaDaSemana(despesas),
    categorias: gastosPorCategoria(despesas),
    // Sem o mês anterior (carregando ou com erro), a comparação some em vez de travar a tela.
    variacao: doMesAnterior.data ? variacaoMensal(despesas, doMesAnterior.data, mes) : null,
    // Espera o mês anterior para o título não trocar de frase depois de aparecer.
    insight: doMesAnterior.isPending ? null : gerarInsight(despesas, doMesAnterior.data ?? [], mes),
    carregando: doMes.isPending,
    erro: doMes.error,
    tentarDeNovo: () => void doMes.refetch(),
  };
}

export type DadosDeRelatorios = ReturnType<typeof useDadosDeRelatorios>;
