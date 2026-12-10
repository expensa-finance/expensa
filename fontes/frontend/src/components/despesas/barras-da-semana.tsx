import type { GastoDoDiaDaSemana } from "../../utils/resumo-despesas";
import { formatarMoeda } from "../../utils/formatters";

// `inicio`: Visão geral (web), rótulos "Seg", "Ter". `relatorios`: Relatórios, rótulos "S", "T".
const variantes = {
  inicio: {
    lista: "h-[140px] gap-3 pt-2",
    barra: "rounded-lg",
    alturaMaxima: 108,
    rotulo: "text-[11px]",
    destaque: "font-semibold text-accent",
    usarInicial: false,
  },
  relatorios: {
    lista: "h-[132px] gap-2",
    barra: "rounded-md",
    alturaMaxima: 100,
    rotulo: "text-[10px]",
    destaque: "font-semibold text-text-primary",
    usarInicial: true,
  },
} as const;

type Props = {
  /** De segunda a domingo, como devolve `gastosPorDiaDaSemana`. */
  dias: GastoDoDiaDaSemana[];
  variante: keyof typeof variantes;
};

/** Barras do total gasto em cada dia da semana; o dia de maior gasto fica em destaque. */
export function BarrasDaSemana({ dias, variante }: Props) {
  const v = variantes[variante];
  const maior = Math.max(...dias.map((d) => d.total));

  return (
    <ul aria-label="Total por dia da semana" className={`flex items-end ${v.lista}`}>
      {dias.map((dia) => {
        const destaque = maior > 0 && dia.total === maior;
        return (
          <li key={dia.nome} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
            <span
              className={`w-full ${v.barra} ${destaque ? "bg-accent" : "bg-ink/12"}`}
              style={{ height: `${maior > 0 ? Math.max(4, (dia.total / maior) * v.alturaMaxima) : 4}px` }}
              aria-hidden
            />
            <span className={`${v.rotulo} ${destaque ? v.destaque : "text-text-secondary"}`} aria-hidden>
              {v.usarInicial ? dia.inicial : dia.rotulo}
            </span>
            <span className="sr-only">
              {dia.nome}: {formatarMoeda(dia.total)}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
