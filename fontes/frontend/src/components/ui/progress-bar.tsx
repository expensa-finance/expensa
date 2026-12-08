import type { HTMLAttributes } from "react";

const sizes = {
  xs: "h-[5px]",
  sm: "h-[7px]",
  md: "h-2",
  lg: "h-2.5",
} as const;

const fills = {
  accent: "bg-accent",
  ink: "bg-ink",
  mint: "bg-mint",
  muted: "bg-ink/35",
  danger: "bg-danger",
  dangerOnDark: "bg-danger-on-dark",
} as const;

const tracks = {
  light: "bg-tint-strong",
  dark: "bg-white/10",
} as const;

type Props = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  value: number;
  max?: number;
  /** Descrição lida por leitores de tela (ex.: "Alimentação: 65% do limite"). */
  label: string;
  size?: keyof typeof sizes;
  tone?: keyof typeof fills;
  /** Fundo da trilha: `light` sobre cartões claros, `dark` sobre cartões escuros. */
  surface?: keyof typeof tracks;
};

export function ProgressBar({
  value,
  max = 100,
  label,
  size = "sm",
  tone = "accent",
  surface = "light",
  className = "",
  ...props
}: Props) {
  const percent = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.min(Math.max(value, 0), max)}
      className={`w-full overflow-hidden rounded-full ${tracks[surface]} ${sizes[size]} ${className}`}
      {...props}
    >
      <div
        className={`h-full rounded-full transition-[width] duration-300 ${fills[tone]}`}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}
