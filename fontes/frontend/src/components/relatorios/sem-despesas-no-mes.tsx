import { Link } from "react-router";
import { Mic } from "lucide-react";
import { foco } from "../../utils/estilos";
import { formatarNomeDoMes } from "../../utils/formatters";

/** Mês sem despesas: no lugar dos gráficos, um aviso e (no mês atual) o atalho para registrar. */
export function SemDespesasNoMes({ mes, ehMesAtual }: { mes: string; ehMesAtual: boolean }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-card bg-tint px-5 py-9 text-center">
      <p className="text-[13px] text-text-secondary">Nenhuma despesa em {formatarNomeDoMes(mes)}.</p>
      {ehMesAtual && (
        <Link
          to="/app/registrar"
          className={`inline-flex h-10 items-center gap-2 rounded-full bg-accent px-4 text-[13px] font-medium text-paper transition-colors hover:bg-accent/90 ${foco}`}
        >
          <Mic className="size-4" aria-hidden />
          Falar uma despesa
        </Link>
      )}
    </div>
  );
}
