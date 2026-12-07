import { Link } from "react-router";
import { ProgressBar } from "../ui/progress-bar";
import { foco } from "../../utils/estilos";
import { formatarMoeda } from "../../utils/formatters";
import type { ResumoDoMes } from "../../utils/resumo-despesas";

/** Barra do limite e o texto embaixo dela ("R$ 1.157,40 disponíveis · limite R$ 3.000"). */
export function BarraDoLimite({ resumo, limite, tom }: { resumo: ResumoDoMes; limite: number | null; tom: "claro" | "escuro" }) {
  const escuro = tom === "escuro";
  if (limite === null) {
    return (
      <p className={`text-xs ${escuro ? "text-on-dark-soft" : "text-text-secondary"}`}>
        Sem limite para este mês.{" "}
        <Link
          to="/app/orcamento"
          className={`font-semibold underline-offset-4 hover:underline ${escuro ? "text-mint" : "text-accent"} ${foco}`}
        >
          Definir limite
        </Link>
      </p>
    );
  }

  const restante = limite - resumo.total;
  return (
    <>
      <ProgressBar
        value={resumo.total}
        max={limite}
        size="md"
        tone={escuro ? "mint" : "ink"}
        surface={escuro ? "dark" : "light"}
        label={`${formatarMoeda(resumo.total)} gastos de ${formatarMoeda(limite)}`}
      />
      <div className="flex items-baseline justify-between gap-3">
        <span className={`text-xs lg:text-[12.5px] ${escuro ? "text-on-dark-soft" : "text-text-secondary"}`}>
          {restante >= 0
            ? `${formatarMoeda(restante)} disponíveis`
            : `${formatarMoeda(-restante)} acima do limite`}
        </span>
        <span className={`font-mono text-[11px] lg:text-[11.5px] ${escuro ? "text-on-dark-muted" : "text-text-tertiary"}`}>
          limite {formatarMoeda(limite, { centavos: false })}
        </span>
      </div>
    </>
  );
}
