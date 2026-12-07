import { Link } from "react-router";
import { Mic, X } from "lucide-react";
import { Button } from "../ui/button";
import type { DadosDeDespesas } from "../../services/use-dados-despesas";
import { foco } from "../../utils/estilos";
import { formatarNomeDoMes } from "../../utils/formatters";

/** Nada para mostrar: mês sem despesas ou filtros que não acham nada. */
export function SemResultados({ dados }: { dados: DadosDeDespesas }) {
  const { temFiltro, filtros, mes } = dados;
  if (temFiltro) {
    return (
      <div className="flex flex-col items-center gap-3 py-12 text-center">
        <p className="text-[13.5px] text-text-secondary">Nenhuma despesa encontrada com esses filtros.</p>
        <Button variant="secondary" size="sm" icon={X} onClick={filtros.limpar}>
          Limpar filtros
        </Button>
      </div>
    );
  }
  return (
    <div className="flex flex-col items-center gap-3 py-12 text-center">
      <p className="text-[13.5px] text-text-secondary">Nenhuma despesa em {formatarNomeDoMes(mes)}.</p>
      <Link
        to="/app/registrar"
        className={`inline-flex items-center gap-2 rounded-box bg-accent px-4 py-2.5 text-[13px] font-medium text-paper transition-colors hover:bg-accent/90 ${foco}`}
      >
        <Mic className="size-4" aria-hidden />
        Falar uma despesa
      </Link>
    </div>
  );
}
