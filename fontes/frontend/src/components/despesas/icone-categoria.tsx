import { createElement } from "react";
import { iconeDaCategoria } from "../../utils/categoria-icones";

// `md`: listas do celular. `sm`: lista da Visão geral (web). `xs`: tabela de Despesas (web).
// `xxs`: "Por categoria" de Relatórios.
const sizes = {
  md: { caixa: "size-10 rounded-[13px]", icone: "size-[18px]" },
  sm: { caixa: "size-[38px] rounded-[11px]", icone: "size-[17px]" },
  xs: { caixa: "size-[34px] rounded-field", icone: "size-4" },
  xxs: { caixa: "size-7 rounded-[9px]", icone: "size-3.5" },
} as const;

type Props = {
  /** Nome da categoria; o ícone vem de `utils/categoria-icones`. */
  categoria: string;
  size?: keyof typeof sizes;
  className?: string;
};

/**
 * Só o ícone da categoria, sem a caixa (rodapé do gráfico da Visão geral).
 * Usa `createElement` porque o componente do Lucide vem de uma busca no mapa.
 */
export function GlifoCategoria({ categoria, className = "" }: { categoria: string; className?: string }) {
  return createElement(iconeDaCategoria(categoria), { className, "aria-hidden": true });
}

/** Quadrado com o ícone da categoria, à esquerda de cada despesa. Decorativo: a categoria aparece em texto. */
export function IconeCategoria({ categoria, size = "md", className = "" }: Props) {
  return (
    <span className={`grid shrink-0 place-items-center bg-tint text-ink ${sizes[size].caixa} ${className}`} aria-hidden>
      <GlifoCategoria categoria={categoria} className={sizes[size].icone} />
    </span>
  );
}
