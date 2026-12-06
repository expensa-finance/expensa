import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { formatarNomeDoMes, formatarPercentual } from "../../utils/formatters";

// `claro`: sobre o papel (Início no celular). `escuro`: dentro do cartão escuro (Visão geral na web).
const tons = {
  claro: "bg-tint px-[9px] text-ink",
  escuro: "bg-dark-soft px-2.5 font-mono text-mint",
} as const;

type Props = {
  /** Fração em relação ao mês anterior (`-0.12` = 12% a menos). */
  variacao: number;
  /** Mês anterior, `AAAA-MM`. */
  mesAnterior: string;
  tom?: keyof typeof tons;
};

/** "↘ 12% vs. fev": quanto o gasto do mês subiu ou caiu em relação ao anterior. */
export function PilulaVariacao({ variacao, mesAnterior, tom = "claro" }: Props) {
  const percentual = formatarPercentual(Math.abs(variacao));
  const Icone = variacao < 0 ? ArrowDownRight : ArrowUpRight;
  const sentido = variacao < 0 ? "a menos que" : "a mais que";
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full py-1 text-[11px] font-medium whitespace-nowrap ${tons[tom]}`}
      aria-label={`${percentual} ${sentido} ${formatarNomeDoMes(mesAnterior)}`}
    >
      <Icone className="size-[11px]" aria-hidden />
      {percentual} vs. {formatarNomeDoMes(mesAnterior, { curto: true })}
    </span>
  );
}
