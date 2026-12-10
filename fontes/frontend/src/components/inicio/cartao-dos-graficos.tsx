import { Card } from "../ui/card";
import { Money } from "../ui/money";
import { ProgressBar } from "../ui/progress-bar";
import { Esqueleto } from "../feedback/esqueleto";
import { BarrasDaSemana } from "../despesas/barras-da-semana";
import { GlifoCategoria } from "../despesas/icone-categoria";
import type { DadosDoInicio } from "../../services/use-dados-inicio";
import { formatarMoeda } from "../../utils/formatters";
import { gastosPorCategoria, gastosPorDiaDaSemana } from "../../utils/resumo-despesas";

/** Categorias no rodapé do gráfico. */
const CATEGORIAS_NO_GRAFICO = 4;

export function CartaoDosGraficos({ dados }: { dados: DadosDoInicio }) {
  const { despesas, resumo, carregando } = dados;
  const porDia = gastosPorDiaDaSemana(despesas);
  const categorias = gastosPorCategoria(despesas).slice(0, CATEGORIAS_NO_GRAFICO);

  return (
    <Card as="section" padding="lg" aria-labelledby="graficos" className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <h2 id="graficos" className="font-display text-base font-semibold">
          Gastos por dia e categoria
        </h2>
        {!carregando && resumo.quantidade > 0 && (
          <span className="font-mono text-[11.5px] text-text-secondary">
            média {formatarMoeda(resumo.mediaDiaria, { centavos: false })}/dia
          </span>
        )}
      </div>

      {carregando ? (
        <Esqueleto className="h-[300px]" />
      ) : resumo.quantidade === 0 ? (
        <p className="py-10 text-center text-[13px] text-text-secondary">Nenhuma despesa neste mês.</p>
      ) : (
        <>
          <BarrasDaSemana dias={porDia} variante="inicio" />

          <ul aria-label="Total por categoria" className="flex flex-col gap-3 border-t border-line pt-3.5">
            {categorias.map(({ categoria, total }, i) => (
              <li key={categoria.id} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2 text-[13px] font-medium">
                    <GlifoCategoria categoria={categoria.nome} className="size-3.5 text-text-secondary" />
                    {categoria.nome}
                  </span>
                  <Money value={total} size="xs" tone="secondary" light />
                </div>
                <ProgressBar
                  value={total}
                  max={resumo.total}
                  size="xs"
                  tone={i === 0 ? "accent" : "muted"}
                  label={`${categoria.nome}: ${formatarMoeda(total)} de ${formatarMoeda(resumo.total)}`}
                />
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}
