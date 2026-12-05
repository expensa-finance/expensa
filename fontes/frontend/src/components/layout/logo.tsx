// O SVG de `src/assets` só tem a versão clara. A marca é desenhada com os
// tokens para servir também sobre o fundo escuro (telas de entrada).
const tones = {
  light: { marca: "bg-ink", barra: "bg-accent", palavra: "text-text-primary" },
  dark: { marca: "border border-white/10 bg-dark-soft", barra: "bg-mint", palavra: "text-paper" },
} as const;

const sizes = {
  md: { marca: "size-[30px] rounded-field", barras: ["h-2", "h-[17px]", "h-[11px]"], palavra: "text-xl", gap: "gap-2.5" },
  lg: { marca: "size-[34px] rounded-field", barras: ["h-[9px]", "h-[18px]", "h-3"], palavra: "text-[22px]", gap: "gap-3" },
} as const;

type Props = {
  tone?: keyof typeof tones;
  size?: keyof typeof sizes;
  /** Só o quadrado com as barras, sem a palavra "expensa". */
  somenteMarca?: boolean;
  className?: string;
};

export function Logo({ tone = "light", size = "md", somenteMarca = false, className = "" }: Props) {
  const t = tones[tone];
  const s = sizes[size];
  return (
    <span
      className={`inline-flex items-center ${s.gap} ${className}`}
      {...(somenteMarca ? { role: "img", "aria-label": "Expensa" } : {})}
    >
      <span className={`flex shrink-0 items-center justify-center gap-[3px] ${s.marca} ${t.marca}`} aria-hidden>
        {s.barras.map((altura, i) => (
          <span key={i} className={`w-1 rounded-full ${altura} ${t.barra}`} />
        ))}
      </span>
      {!somenteMarca && (
        <span className={`font-display font-semibold tracking-[-0.7px] ${s.palavra} ${t.palavra}`}>expensa</span>
      )}
    </span>
  );
}
