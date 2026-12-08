import { Sparkles } from "lucide-react";
import type { Insight } from "../../utils/insight-do-mes";

/** Cartão escuro com a frase de destaque do mês (ver `utils/insight-do-mes.ts`). */
export function CartaoDeInsight({ insight }: { insight: Insight }) {
  return (
    <section aria-labelledby="insight-do-mes" className="flex gap-3 rounded-cta bg-dark px-4 py-[15px]">
      <span className="grid size-[26px] shrink-0 place-items-center rounded-full bg-dark-soft" aria-hidden>
        <Sparkles className="size-3.5 text-mint" />
      </span>
      <div className="flex min-w-0 flex-col gap-[5px]">
        <h2 id="insight-do-mes" className="font-display text-[13px] font-semibold text-paper">
          {insight.titulo}
        </h2>
        <p className="text-[11.5px] leading-[1.45] text-on-dark-soft">{insight.texto}</p>
      </div>
    </section>
  );
}
