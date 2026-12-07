import { useId, type ReactNode } from "react";
import { ChevronRight, type LucideIcon } from "lucide-react";

type Props = {
  icone: LucideIcon;
  rotulo: string;
  erro?: string;
  /** Recebe o `id` que o controle precisa ter, para o rótulo apontar para ele. */
  children: (id: string) => ReactNode;
};

/** Linha "rótulo à esquerda, valor editável à direita" da revisão da despesa. */
export function LinhaDeCampo({ icone: Icone, rotulo, erro, children }: Props) {
  const id = useId();
  return (
    <div className="border-b border-line">
      <div className="flex items-center justify-between gap-4 py-[13px] text-[13px]">
        <label htmlFor={id} className="flex shrink-0 items-center gap-2 text-text-secondary">
          <Icone className="size-3.5" aria-hidden />
          {rotulo}
        </label>
        <div className="flex min-w-0 items-center gap-1.5 rounded-field font-medium text-text-primary focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-mint-mid">
          {children(id)}
          <ChevronRight className="size-3.5 shrink-0 text-text-tertiary" aria-hidden />
        </div>
      </div>
      {erro && (
        <p role="alert" className="pb-2 text-xs font-medium text-danger">
          {erro}
        </p>
      )}
    </div>
  );
}
