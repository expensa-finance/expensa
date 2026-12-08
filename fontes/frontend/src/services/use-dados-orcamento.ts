import { orcamentoPorCategoria, resumirOrcamento } from "../utils/resumo-orcamento";
import { useCategoriasQuery } from "./use-categorias-query";
import { useMesSelecionado } from "./use-mes-selecionado";
import { useOrcamentoQuery } from "./use-orcamento-query";
import { useTransacoesQuery } from "./use-transacoes-query";

/**
 * Tudo o que a tela de Orçamento precisa. `dados` só existe com as três
 * respostas: sem isso, uma falha em `/orcamento` apareceria como "sem meta" e
 * a pessoa poderia salvar por cima do que já tinha definido.
 */
export function useDadosDoOrcamento() {
  const { mes, definirMes, ehMesAtual } = useMesSelecionado();
  const transacoes = useTransacoesQuery({ mes });
  const orcamento = useOrcamentoQuery(mes);
  const categorias = useCategoriasQuery();
  const consultas = [transacoes, orcamento, categorias];

  const dados =
    transacoes.data && orcamento.data && categorias.data
      ? {
          /** As metas como vieram da API, para preencher o formulário. */
          metas: orcamento.data,
          resumo: resumirOrcamento(transacoes.data, orcamento.data.limite, mes),
          categorias: orcamentoPorCategoria(categorias.data, orcamento.data.categorias, transacoes.data),
        }
      : null;

  return {
    mes,
    definirMes,
    ehMesAtual,
    dados,
    carregando: consultas.some((c) => c.isPending),
    // Se só a atualização em segundo plano falhar, a tela segue com o que já tem.
    erro: consultas.find((c) => c.data === undefined && c.error)?.error ?? null,
    tentarDeNovo: () => {
      for (const consulta of consultas) if (consulta.isError) void consulta.refetch();
    },
  };
}

export type DadosDoOrcamento = ReturnType<typeof useDadosDoOrcamento>;
