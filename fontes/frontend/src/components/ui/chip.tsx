import type { ButtonHTMLAttributes } from "react";
import type { LucideIcon } from "lucide-react";

const sizes = {
  sm: "px-3 py-1.5 text-xs",
  md: "px-3.5 py-2 text-[12.5px]",
} as const;

// `solid` tem fundo de cartão (filtros sobre o papel); `outline` é transparente (filtros dentro de um cartão).
const unselected = {
  solid: "border-line bg-card font-medium text-text-secondary hover:bg-tint",
  outline: "border-line bg-transparent font-medium text-text-secondary hover:bg-tint",
} as const;

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "aria-pressed"> & {
  selected?: boolean;
  size?: keyof typeof sizes;
  variant?: keyof typeof unselected;
  /** Ícone Lucide à esquerda do texto. */
  icon?: LucideIcon;
};

/** Filtro selecionável em forma de pílula (categorias, formas de pagamento, períodos). */
export function Chip({
  selected = false,
  size = "md",
  variant = "solid",
  icon: Icon,
  type = "button",
  className = "",
  children,
  ...props
}: Props) {
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={`relative inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full border whitespace-nowrap transition-colors after:absolute after:-inset-1 after:content-[''] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint-mid disabled:cursor-not-allowed disabled:opacity-50 ${sizes[size]} ${selected ? "border-transparent bg-accent font-semibold text-paper" : unselected[variant]} ${className}`}
      {...props}
    >
      {Icon && <Icon className="size-3.5 shrink-0" aria-hidden />}
      {children}
    </button>
  );
}
