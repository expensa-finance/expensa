import { IconeCategoria } from "../despesas/icone-categoria";
import { Card } from "../ui/card";
import { Money } from "../ui/money";
import { ProgressBar } from "../ui/progress-bar";
import { formatarMoeda } from "../../utils/formatters";
import type { OrcamentoDaCategoria, Situacao, UsoDoLimite } from "../../utils/resumo-orcamento";

// O cartão continua branco nos três estados; mudam a pílula, a barra e o texto de baixo.
const situacoes: Record<Situacao, { pilula: string; barra: "accent" | "ink" | "danger"; texto: string }> = {
  normal: { pilula: "bg-accent-soft text-accent", barra: "accent", texto: "text-text-secondary" },
  alerta: { pilula: "bg-dark text-mint", barra: "ink", texto: "text-text-primary" },
  estourado: { pilula: "bg-danger text-card", barra: "danger", texto: "text-danger" },
};

/** "78% usado · R$ 201,90 restantes", "80% usado · próximo do alerta". */
function descreverUso({ percentual, situacao, restante }: UsoDoLimite): string {
  const usado = `${percentual}% usado`;
  if (situacao === "estourado") return `${usado} · ${formatarMoeda(-restante)} acima do limite`;
  if (restante === 0) return `${usado} · limite atingido`;
  if (situacao === "alerta") return `${usado} · próximo do alerta`;
  return `${usado} · ${formatarMoeda(restante)} restantes`;
}

export function CartaoDeCategoria({ item }: { item: OrcamentoDaCategoria }) {
  const { categoria, gasto, limite, uso } = item;
  const estilo = uso ? situacoes[uso.situacao] : null;

  return (
    <Card as="li" className="flex flex-col justify-between gap-6 xl:min-h-[300px]">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <IconeCategoria categoria={categoria.nome} size="sm" />
          <h3 className="truncate font-display text-[15.5px] font-semibold">{categoria.nome}</h3>
        </div>
        {uso && estilo && (
          <span className={`shrink-0 rounded-full px-[9px] py-1 font-mono text-[11px] font-medium ${estilo.pilula}`} aria-hidden>
            {uso.percentual}%
          </span>
        )}
      </div>

      <div className="flex flex-col gap-2.5">
        <p className="flex flex-wrap items-baseline gap-x-1.5">
          <Money value={gasto} size="lg" />
          {limite !== null && <span className="font-mono text-[12.5px] text-text-secondary">/ {formatarMoeda(limite)}</span>}
        </p>
        {limite !== null && estilo && (
          <ProgressBar value={gasto} max={limite} tone={estilo.barra} label={`${categoria.nome}: ${uso?.percentual}% do limite`} />
        )}
      </div>

      <p className={`text-xs ${estilo?.texto ?? "text-text-secondary"}`}>{uso ? descreverUso(uso) : "Sem limite definido"}</p>
    </Card>
  );
}
