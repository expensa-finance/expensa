import { Download, Search } from "lucide-react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { ErroAoCarregar } from "../feedback/erro-ao-carregar";
import { SeletorDeMes } from "./seletor-de-mes";
import { ChipsDeCategoria } from "./chips-de-categoria";
import { IndicadoresDeDespesas } from "./indicadores-de-despesas";
import { FiltroDePagamento } from "./filtro-de-pagamento";
import { TabelaDeDespesas } from "./tabela-de-despesas";
import type { Transacao } from "../../schemas/transacao";
import type { DadosDeDespesas } from "../../services/use-dados-despesas";
import { baixarArquivo, gerarCsvDespesas } from "../../utils/exportar-csv";
import { formatarMesAno, formatarMoeda } from "../../utils/formatters";
import { contarLancamentos } from "../../utils/resumo-despesas";

function exportarCsv(transacoes: Transacao[], mes: string) {
  baixarArquivo(`despesas-${mes}.csv`, gerarCsvDespesas(transacoes));
}

export function DespesasWeb({ dados }: { dados: DadosDeDespesas }) {
  const { mes, definirMes, filtros, filtradas, resumo, carregando, erro, tentarDeNovo } = dados;

  return (
    <div className="flex flex-col gap-5 px-9 py-7">
      <header className="flex items-center justify-between gap-6">
        <div className="flex min-w-0 flex-col gap-[3px]">
          <h1 className="font-display text-[26px] font-semibold tracking-[-0.7px]">Despesas</h1>
          <p className="truncate text-[12.5px] text-text-secondary">
            {carregando
              ? "Carregando…"
              : `${contarLancamentos(resumo.quantidade)} em ${formatarMesAno(mes).toLocaleLowerCase("pt-BR")} · ${formatarMoeda(resumo.total)} no total`}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2.5">
          <form role="search" onSubmit={(evento) => evento.preventDefault()} className="w-60">
            <Input
              type="search"
              size="sm"
              icon={Search}
              label="Buscar local ou valor"
              hideLabel
              placeholder="Buscar local ou valor..."
              value={filtros.busca}
              onChange={(evento) => filtros.definirBusca(evento.target.value)}
              enterKeyHint="search"
            />
          </form>
          <SeletorDeMes mes={mes} aoMudar={definirMes} variante="web" />
          <Button
            variant="secondary"
            size="sm"
            icon={Download}
            iconClassName="size-3.5"
            disabled={carregando || filtradas.length === 0}
            onClick={() => exportarCsv(filtradas, mes)}
          >
            Exportar CSV
          </Button>
        </div>
      </header>

      {erro ? (
        <ErroAoCarregar titulo="Não foi possível carregar as despesas" erro={erro} aoTentarDeNovo={tentarDeNovo} />
      ) : (
        <>
          <IndicadoresDeDespesas dados={dados} />

          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              {!carregando && resumo.quantidade > 0 && <ChipsDeCategoria dados={dados} comContagem className="flex-wrap" />}
            </div>
            <FiltroDePagamento valor={filtros.formaPagamento} aoMudar={filtros.definirPagamento} />
          </div>

          <TabelaDeDespesas dados={dados} />
        </>
      )}
    </div>
  );
}
