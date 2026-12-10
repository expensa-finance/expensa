import type { HTMLAttributes } from "react";
import { formatarMoeda } from "../../utils/formatters";

const sizes = {
  xs: "text-[12px]",
  sm: "text-[13.5px]",
  md: "text-[15px]",
  lg: "text-[22px] tracking-[-0.7px]",
  xl: "text-[30px] tracking-[-1.2px]",
  display: "text-[40px] tracking-[-1.6px]",
} as const;

const tones = {
  primary: "text-text-primary",
  secondary: "text-text-secondary",
  tertiary: "text-text-secondary",
  accent: "text-accent",
  onDark: "text-on-dark-strong",
  mint: "text-mint",
  paper: "text-paper",
} as const;

type Props = Omit<HTMLAttributes<HTMLSpanElement>, "children"> & {
  /** Valor em reais (ex.: 42.9). */
  value: number;
  size?: keyof typeof sizes;
  tone?: keyof typeof tones;
  /** Peso normal em vez de médio (valores secundários, como "de R$ 3.000,00"). */
  light?: boolean;
  /** Mostra os centavos. Padrão: sim. */
  cents?: boolean;
};

export function Money({
  value,
  size = "md",
  tone = "primary",
  light = false,
  cents = true,
  className = "",
  ...props
}: Props) {
  return (
    <span
      className={`font-mono whitespace-nowrap tabular-nums ${light ? "font-normal" : "font-medium"} ${sizes[size]} ${tones[tone]} ${className}`}
      {...props}
    >
      {formatarMoeda(value, { centavos: cents })}
    </span>
  );
}
