import { Card } from "../ui/card";
import { Money } from "../ui/money";
import { ProgressBar } from "../ui/progress-bar";
import { Esqueleto } from "../feedback/esqueleto";
import { GlifoCategoria } from "../despesas/icone-categoria";
import type { DadosDoInicio } from "../../services/use-dados-inicio";
import { formatarMoeda } from "../../utils/formatters";
import { gastosPorCategoria, gastosPorDiaDaSemana } from "../../utils/resumo-despesas";

/** Categorias no rodapé do gráfico. */
const CATEGORIAS_NO_GRAFICO = 4;

export function CartaoDosGraficos({ dados }: { dados: DadosDoInicio }) {
  const { despesas, resumo, carregando } = dados;
  const porDia = gastosPorDiaDaSemana(despesas);
  const maiorDia = Math.max(...porDia.map((d) => d.total));
  const categorias = gastosPorCategoria(despesas).slice(0, CATEGORIAS_NO_GRAFICO);

  return (
    <Card as="section" padding="lg" aria-labelledby="graficos" className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <h2 id="graficos" className="font-display text-base font-semibold">
          Gastos por dia e categoria
        </h2>
        {!carregando && resumo.quantidade > 0 && (
          <span className="font-mono text-[11.5px] text-text-tertiary">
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
          <ul aria-label="Total por dia da semana" className="flex h-[140px] items-end gap-3 pt-2">
            {porDia.map((dia) => {
              const destaque = dia.total === maiorDia;
              return (
                <li key={dia.rotulo} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                  <span
                    className={`w-full rounded-lg ${destaque ? "bg-accent" : "bg-ink/12"}`}
                    style={{ height: `${maiorDia > 0 ? Math.max(4, (dia.total / maiorDia) * 108) : 4}px` }}
                    aria-hidden
                  />
                  <span className={`text-[11px] ${destaque ? "font-semibold text-accent" : "text-text-tertiary"}`} aria-hidden>
                    {dia.rotulo}
                  </span>
                  <span className="sr-only">
                    {dia.nome}: {formatarMoeda(dia.total)}
                  </span>
                </li>
              );
            })}
          </ul>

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
