import { Money } from "../ui/money";
import { ProgressBar } from "../ui/progress-bar";
import { Esqueleto } from "../feedback/esqueleto";
import { IconeCategoria } from "../despesas/icone-categoria";
import type { DadosDeRelatorios } from "../../services/use-dados-relatorios";
import { formatarMoeda, formatarPercentual } from "../../utils/formatters";

/**
 * "Por categoria": todas as categorias do mês, da que mais gastou para a que
 * menos gastou. A barra mostra a fatia de cada uma no total; a maior fica em verde.
 */
export function GastosPorCategoria({ dados }: { dados: DadosDeRelatorios }) {
  const { categorias, resumo, carregando } = dados;
  return (
    <section aria-labelledby="por-categoria" className="flex flex-col gap-3.5">
      <h2 id="por-categoria" className="font-display text-[15px] font-semibold">
        Por categoria
      </h2>
      {carregando ? (
        <Esqueleto className="h-48" />
      ) : (
        <ul className="flex flex-col gap-3.5">
          {categorias.map(({ categoria, total }, i) => (
            <li key={categoria.id} className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-3">
                <span className="flex min-w-0 items-center gap-[9px]">
                  <IconeCategoria categoria={categoria.nome} size="xxs" />
                  <span className="truncate text-[13.5px] font-medium">{categoria.nome}</span>
                </span>
                <Money value={total} size="sm" tone="secondary" light />
              </div>
              <ProgressBar
                value={total}
                max={resumo.total}
                size="xs"
                tone={i === 0 ? "accent" : "muted"}
                label={`${categoria.nome}: ${formatarPercentual(total / resumo.total)} do total, ${formatarMoeda(total)}`}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
