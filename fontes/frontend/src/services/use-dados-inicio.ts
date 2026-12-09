import { somarMeses } from "../utils/formatters";
import { resumirMes, somenteDespesas, variacaoMensal } from "../utils/resumo-despesas";
import { useMesSelecionado } from "./use-mes-selecionado";
import { useOrcamentoQuery } from "./use-orcamento-query";
import { useTransacoesQuery } from "./use-transacoes-query";

/** O limite do mês. `valor: null` só quando a API respondeu que não há meta. */
export type EstadoDoLimite =
  | { situacao: "carregando" }
  | { situacao: "erro"; tentarDeNovo: () => void }
  | { situacao: "pronto"; valor: number | null };

/** Tudo o que a tela precisa, buscado uma vez e repassado às duas versões (celular e web). */
export function useDadosDoInicio() {
  const { mes, definirMes, ehMesAtual } = useMesSelecionado();
  const mesAnterior = somarMeses(mes, -1);
  const doMes = useTransacoesQuery({ mes });
  const doMesAnterior = useTransacoesQuery({ mes: mesAnterior });
  const orcamento = useOrcamentoQuery(mes);
  // `data` vem antes do erro: se só a atualização falhar, o limite em cache continua na tela.
  const limite: EstadoDoLimite = orcamento.data
    ? { situacao: "pronto", valor: orcamento.data.limite }
    : orcamento.isError
      ? { situacao: "erro", tentarDeNovo: () => void orcamento.refetch() }
      : { situacao: "carregando" };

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
    limite,
    carregando: doMes.isPending,
    erro: doMes.error,
    tentarDeNovo: () => void doMes.refetch(),
  };
}

export type DadosDoInicio = ReturnType<typeof useDadosDoInicio>;
