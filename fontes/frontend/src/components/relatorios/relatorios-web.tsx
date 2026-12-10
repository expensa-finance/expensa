import { Download } from "lucide-react";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { ErroAoCarregar } from "../feedback/erro-ao-carregar";
import { SeletorDeMes } from "../despesas/seletor-de-mes";
import { TotalGasto } from "./total-gasto";
import { CartaoGastosPorDia } from "./cartao-gastos-por-dia";
import { GastosPorCategoria } from "./gastos-por-categoria";
import { CartaoDeInsight } from "./cartao-de-insight";
import { SemDespesasNoMes } from "./sem-despesas-no-mes";
import type { DadosDeRelatorios } from "../../services/use-dados-relatorios";
import { baixarCsvDoMes } from "../../utils/exportar-csv";
import { formatarMesAno } from "../../utils/formatters";
import { contarLancamentos } from "../../utils/resumo-despesas";

/**
 * O Figma só tem Relatórios no celular. Na web, as mesmas peças entram no
 * cabeçalho e no grid das outras telas: à esquerda o total e os dias, à
 * direita as categorias e o insight.
 */
export function RelatoriosWeb({ dados }: { dados: DadosDeRelatorios }) {
  const { mes, definirMes, ehMesAtual, despesas, resumo, insight, carregando, erro, tentarDeNovo } = dados;
  const vazio = !carregando && resumo.quantidade === 0;

  return (
    <div className="flex flex-col gap-5 px-9 py-7">
      <header className="flex items-center justify-between gap-6">
        <div className="flex min-w-0 flex-col gap-[3px]">
          <h1 className="font-display text-[26px] font-semibold tracking-[-0.7px]">Relatórios</h1>
          <p className="truncate text-[12.5px] text-text-secondary">
            {formatarMesAno(mes)}
            {!carregando && ` · ${contarLancamentos(resumo.quantidade)}`}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2.5">
          <SeletorDeMes mes={mes} aoMudar={definirMes} variante="web" />
          <Button
            variant="secondary"
            size="sm"
            icon={Download}
            iconClassName="size-3.5"
            disabled={carregando || vazio}
            onClick={() => baixarCsvDoMes(despesas, mes)}
          >
            Exportar CSV
          </Button>
        </div>
      </header>

      {erro ? (
        <ErroAoCarregar titulo="Não foi possível carregar os relatórios" erro={erro} aoTentarDeNovo={tentarDeNovo} />
      ) : (
        // Sem despesas, uma coluna só: o aviso ocupa a largura toda, centralizado.
        <div className={`grid items-start gap-5 ${vazio ? "" : "xl:grid-cols-2"}`}>
          <div className="flex flex-col gap-5">
            <Card padding="lg">
              <TotalGasto dados={dados} />
            </Card>
            {vazio ? <SemDespesasNoMes mes={mes} ehMesAtual={ehMesAtual} /> : <CartaoGastosPorDia dados={dados} />}
          </div>
          {!vazio && (
            <div className="flex flex-col gap-5">
              <Card padding="lg">
                <GastosPorCategoria dados={dados} />
              </Card>
              {insight && <CartaoDeInsight insight={insight} />}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
