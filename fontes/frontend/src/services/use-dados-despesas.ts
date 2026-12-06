import { somarMeses } from "../utils/formatters";
import {
  filtrarTransacoes,
  gastosPorCategoria,
  resumirMes,
  somenteDespesas,
  variacaoMensal,
} from "../utils/resumo-despesas";
import { useCategoriasQuery } from "./use-categorias-query";
import { useFiltrosDeDespesas } from "./use-filtros-despesas";
import { useMesSelecionado } from "./use-mes-selecionado";
import { useTransacoesQuery } from "./use-transacoes-query";

/**
 * Busca o mês inteiro e filtra aqui: a lista de um mês é pequena, o filtro
 * responde na hora e os contadores dos chips ("Alimentação (9)") saem da
 * mesma lista. Se um dia os meses ficarem grandes, os filtros podem ir para
 * a API (`categoriaId` e `busca` já existem no contrato).
 */
export function useDadosDeDespesas() {
  const { mes, definirMes } = useMesSelecionado();
  const filtros = useFiltrosDeDespesas();
  const mesAnterior = somarMeses(mes, -1);
  const doMes = useTransacoesQuery({ mes });
  const doMesAnterior = useTransacoesQuery({ mes: mesAnterior });
  const categoriasQuery = useCategoriasQuery();

  const despesas = somenteDespesas(doMes.data ?? []);
  const filtradas = filtrarTransacoes(despesas, filtros);

  // Chips: as categorias do mês, das com mais lançamentos para as com menos.
  const categorias = gastosPorCategoria(despesas)
    .sort((a, b) => b.quantidade - a.quantidade)
    .map(({ categoria, quantidade }) => ({ ...categoria, quantidade }));
  // A categoria escolhida continua visível mesmo sem lançamentos no mês (ex.: depois de trocar o mês).
  const escolhida = categoriasQuery.data?.find((c) => c.id === filtros.categoriaId);
  if (escolhida && !categorias.some((c) => c.id === escolhida.id)) {
    categorias.push({ id: escolhida.id, nome: escolhida.nome, quantidade: 0 });
  }

  return {
    mes,
    definirMes,
    mesAnterior,
    filtros,
    temFiltro: filtros.categoriaId !== undefined || filtros.formaPagamento !== undefined || filtros.busca.trim() !== "",
    despesas,
    filtradas,
    categorias,
    resumo: resumirMes(despesas, mes),
    variacao: doMesAnterior.data ? variacaoMensal(despesas, doMesAnterior.data, mes) : null,
    carregando: doMes.isPending,
    erro: doMes.error,
    tentarDeNovo: () => void doMes.refetch(),
  };
}

export type DadosDeDespesas = ReturnType<typeof useDadosDeDespesas>;
