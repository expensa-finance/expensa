import type { HTMLAttributes } from "react";
import type { LucideIcon } from "lucide-react";

const variants = {
  soft: "bg-accent-soft text-accent",
  tint: "bg-tint text-text-secondary",
  dark: "bg-dark-soft text-on-dark",
  mint: "bg-dark-soft text-mint",
  mintSoft: "bg-mint/25 text-ink",
} as const;

const sizes = {
  sm: "gap-1 px-2.5 py-1 text-[10.5px]",
  md: "gap-1.5 px-3 py-1.5 text-[11px]",
} as const;

type Props = HTMLAttributes<HTMLSpanElement> & {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  /** Usa a fonte mono, para números e percentuais (ex.: "-12%"). */
  mono?: boolean;
  /** Ícone Lucide à esquerda do texto. */
  icon?: LucideIcon;
};

/** Etiqueta estática (não interativa): status, variação, categoria, confiança. */
export function Badge({
  variant = "tint",
  size = "sm",
  mono = false,
  icon: Icon,
  className = "",
  children,
  ...props
}: Props) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full font-medium whitespace-nowrap ${mono ? "font-mono" : ""} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {Icon && <Icon className="size-3 shrink-0" aria-hidden />}
      {children}
    </span>
  );
}
