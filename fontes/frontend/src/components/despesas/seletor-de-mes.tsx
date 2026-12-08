import { useId } from "react";
import { Calendar, ChevronDown } from "lucide-react";
import { chaveMes, formatarMesAno, somarMeses } from "../../utils/formatters";

/** Quantos meses para trás o seletor oferece. */
const MESES_NO_SELETOR = 12;

const moldura = "gap-2 border border-line bg-card px-3.5 focus-within:border-accent hover:bg-tint";

const variantes = {
  // Celular: ocupa a linha ao lado do botão de filtros ("Março de 2025").
  celular: {
    caixa: `h-11 rounded-control ${moldura}`,
    icone: "text-text-tertiary",
    texto: "pr-6 text-[13px] font-medium",
    seta: "right-3.5 size-[15px]",
    compacto: false,
  },
  // Web: pílula na barra do topo ("Março 2025").
  web: {
    caixa: `h-10 rounded-box ${moldura}`,
    icone: "text-text-secondary",
    texto: "pr-6 text-[13px] font-medium",
    seta: "right-3.5 size-[15px]",
    compacto: true,
  },
  // Texto discreto abaixo do título (Relatórios no celular): "Março de 2025 ⌄".
  texto: {
    caixa:
      "-mx-1 h-6 self-start rounded-md px-1 hover:bg-tint has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-mint-mid",
    icone: null,
    texto: "pr-4 text-xs text-text-secondary field-sizing-content",
    seta: "right-1 size-3",
    compacto: false,
  },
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
    <div className={`relative flex items-center transition-colors ${v.caixa} ${className}`}>
      <label htmlFor={id} className="sr-only">
        Mês
      </label>
      {v.icone && <Calendar className={`size-3.5 shrink-0 ${v.icone}`} aria-hidden />}
      <select
        id={id}
        value={mes}
        onChange={(evento) => aoMudar(evento.target.value)}
        className={`min-w-0 flex-1 cursor-pointer appearance-none bg-transparent outline-none ${v.texto}`}
      >
        {meses.map((chave) => (
          <option key={chave} value={chave}>
            {formatarMesAno(chave, { compacto: v.compacto })}
          </option>
        ))}
      </select>
      <ChevronDown className={`pointer-events-none absolute text-text-tertiary ${v.seta}`} aria-hidden />
    </div>
  );
}
