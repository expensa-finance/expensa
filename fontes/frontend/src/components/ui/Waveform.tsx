import type { HTMLAttributes } from "react";

// Padrão determinístico para quando não há áudio (tela de repouso e demonstração).
function defaultLevels(count: number): number[] {
  return Array.from({ length: count }, (_, i) =>
    Math.min(1, 0.15 + Math.abs(Math.sin(i * 1.7) + Math.sin(i * 0.6)) * 0.45),
  );
}

const gaps = {
  sm: "gap-[3px]",
  md: "gap-1",
  lg: "gap-[5px]",
} as const;

type Props = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Nível de cada barra, de 0 a 1 (na A4, vem do `AnalyserNode`). Sem ele, usa um padrão fixo. */
  levels?: number[];
  /** Quantidade de barras quando `levels` não é passado. */
  bars?: number;
  /** Altura total em px (42, 56, 72 e 76 no design). */
  height?: number;
  gap?: keyof typeof gaps;
  /** Anima as barras (ouvindo). Respeita `prefers-reduced-motion`. */
  animated?: boolean;
};

/** Barras de áudio em verde-menta, para fundos escuros. Decorativa: o estado é dito em texto na tela. */
export function Waveform({
  levels,
  bars = 44,
  height = 72,
  gap = "md",
  animated = false,
  className = "",
  ...props
}: Props) {
  const values = levels ?? defaultLevels(bars);

  return (
    <div
      aria-hidden
      className={`flex items-center justify-center ${gaps[gap]} ${className}`}
      style={{ height }}
      {...props}
    >
      {values.map((level, i) => (
        <span
          key={i}
          className={`w-1 shrink-0 rounded-full ${i % 3 === 1 ? "bg-mint-mid" : "bg-mint"} ${animated ? "origin-center animate-wave motion-reduce:animate-none" : ""}`}
          style={{
            height: `${Math.max(8, Math.min(1, Math.max(0, level)) * 100)}%`,
            ...(animated ? { animationDelay: `${(i % 12) * -0.1}s` } : {}),
          }}
        />
      ))}
    </div>
  );
}
