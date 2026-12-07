import { LoaderCircle, Mic, Square } from "lucide-react";
import type { RegistroPorVoz } from "../../services/use-registro-por-voz";
import { foco } from "../../utils/estilos";

/** O botão redondo do celular: grava, finaliza e, enquanto a IA trabalha, só mostra que está ocupado. */
export function BotaoDeGravar({ registro }: { registro: RegistroPorVoz }) {
  const { fase, online, gravar, finalizar } = registro;
  const gravando = fase === "gravando";
  const ocupado = fase === "pedindo-permissao" || fase === "enviando" || fase === "processando";

  const rotulo = gravando ? "Finalizar gravação" : "Gravar despesa";
  const Icone = gravando ? Square : ocupado ? LoaderCircle : Mic;
  const legenda = gravando
    ? "Toque para finalizar"
    : ocupado
      ? ""
      : online
        ? "Toque para gravar"
        : "Sem conexão";

  return (
    <div className="flex flex-col items-center gap-4">
      <button
        type="button"
        aria-label={rotulo}
        disabled={ocupado || (!gravando && !online) || fase === "rascunho"}
        onClick={gravando ? finalizar : gravar}
        className={`grid size-[78px] place-items-center rounded-full bg-accent text-paper shadow-mint-glow transition-colors hover:bg-accent/90 disabled:cursor-not-allowed disabled:opacity-60 ${foco}`}
      >
        <Icone
          className={`size-6 ${gravando ? "fill-current" : ""} ${ocupado ? "animate-spin motion-reduce:animate-none" : ""}`}
          aria-hidden
        />
      </button>
      <p className="h-4 text-[12.5px] text-on-dark-muted">{legenda}</p>
    </div>
  );
}
