import { somarMeses } from "../utils/formatters";
import { resumirMes, somenteDespesas, variacaoMensal } from "../utils/resumo-despesas";
import { useMesSelecionado } from "./use-mes-selecionado";
import { useOrcamentoQuery } from "./use-orcamento-query";
import { useTransacoesQuery } from "./use-transacoes-query";

/** Tudo o que a tela precisa, buscado uma vez e repassado às duas versões (celular e web). */
export function useDadosDoInicio() {
  const { mes, definirMes, ehMesAtual } = useMesSelecionado();
  const mesAnterior = somarMeses(mes, -1);
  const doMes = useTransacoesQuery({ mes });
  const doMesAnterior = useTransacoesQuery({ mes: mesAnterior });
  const orcamento = useOrcamentoQuery(mes);

  const despesas = somenteDespesas(doMes.data ?? []);
  return {
    mes,
    definirMes,
    ehMesAtual,
    mesAnterior,
    despesas,
    resumo: resumirMes(despesas, mes),
    // Sem o mês anterior (carregando ou com erro), a pílula some em vez de travar a tela.
    variacao: doMesAnterior.data ? variacaoMensal(despesas, doMesAnterior.data, mes) : null,
    limite: orcamento.data?.limite ?? null,
    carregando: doMes.isPending,
    erro: doMes.error,
    tentarDeNovo: () => void doMes.refetch(),
  };
}

export type DadosDoInicio = ReturnType<typeof useDadosDoInicio>;
