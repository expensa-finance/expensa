import { useNavigate } from "react-router";
import { X } from "lucide-react";
import { Button } from "../ui/button";
import type { RegistroPorVoz } from "../../services/use-registro-por-voz";
import { formatarDuracao } from "../../utils/formatters";
import { BotaoDeGravar } from "./botao-de-gravar";
import { ConteudoDaGravacao } from "./conteudo-da-gravacao";
import { anuncioDaFase, rotuloDaFase } from "./rotulos";

/** Quantas barras cabem na largura do celular (4 px de barra + 3 px de espaço, 334 px no design). */
export const BARRAS_NO_CELULAR = 48;

/** "Ouvindo" no celular: tela escura cheia, sem a barra inferior (a rota usa `semBarraInferior`). */
export function RegistrarCelular({ registro }: { registro: RegistroPorVoz }) {
  const navigate = useNavigate();
  const { fase, segundos, descartar } = registro;

  function fechar() {
    descartar();
    navigate("/app");
  }

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-dark pt-safe text-paper">
      {/* Brilho no fundo. O design usa um verde-limão sem token; aqui vai o menta, mais baixo. */}
      <div
        aria-hidden
        className="pointer-events-none absolute top-[400px] -left-16 size-[520px] rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--color-mint)_14%,transparent),transparent)]"
      />

      <header className="relative flex h-12 items-center justify-between px-5 pt-2">
        <Button variant="translucent" size="icon" icon={X} aria-label="Fechar" onClick={fechar} />
        <span className="inline-flex h-7 items-center gap-[7px] rounded-full bg-white/6 px-3 text-[11.5px] font-medium tracking-[0.4px] text-on-dark">
          <span className="size-[7px] rounded-full bg-mint" aria-hidden />
          {rotuloDaFase[fase]}
        </span>
        <span role="timer" className="font-mono text-[13px] text-on-dark tabular-nums">
          {formatarDuracao(segundos)}
        </span>
      </header>

      <h1 className="sr-only">Registrar por voz</h1>

      <p role="status" className="sr-only">
        {anuncioDaFase[fase]}
      </p>

      <div className="relative flex flex-1 flex-col justify-center px-7">
        <ConteudoDaGravacao registro={registro} tamanho="celular" barras={BARRAS_NO_CELULAR} />
      </div>

      <footer className="relative flex flex-col items-center pb-[calc(26px+env(safe-area-inset-bottom))]">
        <BotaoDeGravar registro={registro} />
      </footer>
    </div>
  );
}
