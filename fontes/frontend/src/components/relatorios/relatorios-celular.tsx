import { ArrowUpRight } from "lucide-react";
import { Button } from "../ui/button";
import { ErroAoCarregar } from "../feedback/erro-ao-carregar";
import { SeletorDeMes } from "../despesas/seletor-de-mes";
import { TotalGasto } from "./total-gasto";
import { CartaoGastosPorDia } from "./cartao-gastos-por-dia";
import { GastosPorCategoria } from "./gastos-por-categoria";
import { CartaoDeInsight } from "./cartao-de-insight";
import { SemDespesasNoMes } from "./sem-despesas-no-mes";
import type { DadosDeRelatorios } from "../../services/use-dados-relatorios";
import { baixarCsvDoMes } from "../../utils/exportar-csv";

export function RelatoriosCelular({ dados }: { dados: DadosDeRelatorios }) {
  const { mes, definirMes, ehMesAtual, despesas, resumo, insight, carregando, erro, tentarDeNovo } = dados;
  const vazio = !carregando && resumo.quantidade === 0;

  return (
    <div className="flex flex-1 flex-col pt-safe">
      <header className="flex items-center justify-between gap-3 px-5 pt-2.5">
        <div className="flex flex-col gap-[3px]">
          <h1 className="font-display text-[26px] font-semibold tracking-[-0.6px]">Relatórios</h1>
          <SeletorDeMes mes={mes} aoMudar={definirMes} variante="texto" />
        </div>
        <Button
          size="icon"
          icon={ArrowUpRight}
          iconClassName="size-[17px]"
          aria-label="Exportar despesas do mês em CSV"
          disabled={carregando || vazio}
          onClick={() => baixarCsvDoMes(despesas, mes)}
        />
      </header>

      <div className="flex flex-1 flex-col gap-5 px-5 pt-[22px] pb-4">
        {erro ? (
          <ErroAoCarregar titulo="Não foi possível carregar os relatórios" erro={erro} aoTentarDeNovo={tentarDeNovo} />
        ) : (
          <>
            <TotalGasto dados={dados} />
            {vazio ? (
              // No meio do espaço que sobra abaixo do total.
              <div className="flex flex-1 flex-col justify-center">
                <SemDespesasNoMes mes={mes} ehMesAtual={ehMesAtual} />
              </div>
            ) : (
              <>
                <CartaoGastosPorDia dados={dados} />
                <GastosPorCategoria dados={dados} />
                {insight && <CartaoDeInsight insight={insight} />}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
