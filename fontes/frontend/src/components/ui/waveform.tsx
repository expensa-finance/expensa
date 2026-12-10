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
  /**
   * Anima as barras. `wave`: ouvindo. `pulse`: esperando a IA, com um pulso que
   * atravessa as barras. Com `prefers-reduced-motion` (no Windows, "Efeitos de
   * animação" desligados), `wave` para e `pulse` só muda o brilho: a espera
   * continua visível, sem movimento.
   */
  animation?: "wave" | "pulse";
};

const animations = {
  wave: "origin-center animate-wave motion-reduce:animate-none",
  pulse: "origin-center animate-wave-pulse motion-reduce:animate-wave-fade",
} as const;

/** Atraso de cada barra, em segundos (negativo: a animação já começa em andamento). */
function animationDelay(animation: NonNullable<Props["animation"]>, i: number, total: number): string {
  // `wave`: ciclo curto que se repete a cada 12 barras. `pulse`: um pulso só, que percorre todas as barras.
  return animation === "wave" ? `${(i % 12) * -0.1}s` : `${-(total - i) * (1.6 / total)}s`;
}

/** Barras de áudio em verde-menta, para fundos escuros. Decorativa: o estado é dito em texto na tela. */
export function Waveform({
  levels,
  bars = 44,
  height = 72,
  gap = "md",
  animation,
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
          className={`w-1 shrink-0 rounded-full ${i % 3 === 1 ? "bg-mint-mid" : "bg-mint"} ${animation ? animations[animation] : ""}`}
          style={{
            height: `${Math.max(8, Math.min(1, Math.max(0, level)) * 100)}%`,
            ...(animation ? { animationDelay: animationDelay(animation, i, values.length) } : {}),
          }}
        />
      ))}
    </div>
  );
}
