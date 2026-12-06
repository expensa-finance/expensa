import { useId } from "react";
import { Calendar, ChevronDown } from "lucide-react";
import { chaveMes, formatarMesAno, somarMeses } from "../../utils/formatters";

/** Quantos meses para trás o seletor oferece. */
const MESES_NO_SELETOR = 12;

const variantes = {
  // Celular: ocupa a linha ao lado do botão de filtros ("Março de 2025").
  celular: { caixa: "h-11 rounded-control px-3.5", icone: "text-text-tertiary", compacto: false },
  // Web: pílula na barra do topo ("Março 2025").
  web: { caixa: "h-10 rounded-box px-3.5", icone: "text-text-secondary", compacto: true },
} as const;

type Props = {
  /** Mês escolhido, `AAAA-MM`. */
  mes: string;
  aoMudar: (mes: string) => void;
  variante?: keyof typeof variantes;
  className?: string;
};

/**
 * Escolha do mês exibido. Usa o `<select>` nativo por baixo: no celular abre
 * o seletor do sistema e funciona com teclado e leitor de tela sem esforço.
 */
export function SeletorDeMes({ mes, aoMudar, variante = "celular", className = "" }: Props) {
  const id = useId();
  const v = variantes[variante];
  const atual = chaveMes(new Date());
  const meses = Array.from({ length: MESES_NO_SELETOR }, (_, i) => somarMeses(atual, -i));
  if (!meses.includes(mes)) meses.push(mes);

  return (
    <div
      className={`relative flex items-center gap-2 border border-line bg-card transition-colors focus-within:border-accent hover:bg-tint ${v.caixa} ${className}`}
    >
      <label htmlFor={id} className="sr-only">
        Mês
      </label>
      <Calendar className={`size-3.5 shrink-0 ${v.icone}`} aria-hidden />
      <select
        id={id}
        value={mes}
        onChange={(evento) => aoMudar(evento.target.value)}
        className="min-w-0 flex-1 cursor-pointer appearance-none bg-transparent pr-6 text-[13px] font-medium outline-none"
      >
        {meses.map((chave) => (
          <option key={chave} value={chave}>
            {formatarMesAno(chave, { compacto: v.compacto })}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3.5 size-[15px] text-text-tertiary" aria-hidden />
    </div>
  );
}
