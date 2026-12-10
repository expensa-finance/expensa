import { Card } from "../ui/card";
import { Esqueleto } from "../feedback/esqueleto";
import { BarrasDaSemana } from "../despesas/barras-da-semana";
import type { DadosDeRelatorios } from "../../services/use-dados-relatorios";
import { formatarMoeda } from "../../utils/formatters";

/** "Gastos por dia": total de cada dia da semana e a média diária do mês. */
export function CartaoGastosPorDia({ dados }: { dados: DadosDeRelatorios }) {
  const { porDia, resumo, carregando } = dados;
  return (
    <Card as="section" padding="none" aria-labelledby="gastos-por-dia" className="flex flex-col gap-4 px-4 pt-4 pb-3.5">
      <div className="flex items-center justify-between gap-3">
        <h2 id="gastos-por-dia" className="font-display text-[13px] font-semibold">
          Gastos por dia
        </h2>
        {!carregando && (
          <span className="font-mono text-[10.5px] text-text-secondary">
            média {formatarMoeda(resumo.mediaDiaria, { centavos: false })}
            <span className="sr-only"> por dia</span>
          </span>
        )}
      </div>
      {carregando ? <Esqueleto className="h-[132px]" /> : <BarrasDaSemana dias={porDia} variante="relatorios" />}
    </Card>
  );
}
