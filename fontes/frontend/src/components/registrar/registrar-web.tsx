import { useEffect } from "react";
import { Keyboard, Mic, Square } from "lucide-react";
import { Button } from "../ui/button";
import type { RegistroPorVoz } from "../../services/use-registro-por-voz";
import { formatarDuracao } from "../../utils/formatters";
import { ConteudoDaGravacao } from "./conteudo-da-gravacao";
import { PainelDeRevisao } from "./painel-de-revisao";
import { anuncioDaFase, rotuloDaFase } from "./rotulos";

/** Barras do waveform na largura do painel da web (4 px de barra + 5 px de espaço). */
export const BARRAS_NA_WEB = 66;

/** Espaço só vale como atalho quando o foco não está num campo, botão ou link (aí ele faz outra coisa). */
function alvoAceitaEspaco(alvo: EventTarget | null): boolean {
  if (!(alvo instanceof HTMLElement)) return true;
  return !alvo.closest("input, textarea, select, button, a, [contenteditable='true']");
}

/** "Registrar por voz" na web: gravador escuro à esquerda e cartão de revisão à direita. */
export function RegistrarWeb({ registro }: { registro: RegistroPorVoz }) {
  const { fase, segundos, microfone, online, gravar, finalizar, descartar } = registro;
  const gravando = fase === "gravando";
  const podeGravar = fase === "repouso" && online;

  // Atalho "Espaço para falar".
  useEffect(() => {
    function aoTeclar(evento: KeyboardEvent) {
      if (evento.code !== "Space" || evento.repeat || !alvoAceitaEspaco(evento.target)) return;
      if (gravando) {
        evento.preventDefault();
        finalizar();
      } else if (podeGravar) {
        evento.preventDefault();
        gravar();
      }
    }
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [gravando, podeGravar, gravar, finalizar]);

  const pilula = gravando && microfone ? `Gravando · ${microfone}` : rotuloDaFase[fase];

  return (
    <div className="flex min-h-dvh flex-col gap-[22px] px-9 py-7">
      <header className="flex items-center justify-between gap-6">
        <div className="flex min-w-0 flex-col gap-[3px]">
          <h1 className="font-display text-[26px] font-semibold tracking-[-0.7px]">Registrar por voz</h1>
          <p className="text-[12.5px] text-text-secondary">
            Fale naturalmente — o valor, o local, a categoria e o pagamento aparecem para você revisar.
          </p>
        </div>
        <span className="inline-flex h-9 items-center gap-2 rounded-field bg-card px-3.5 font-mono text-[11.5px] text-text-secondary">
          <Keyboard className="size-3.5" aria-hidden />
          Espaço para falar
        </span>
      </header>

      <p role="status" className="sr-only">
        {anuncioDaFase[fase]}
      </p>

      <div className="grid flex-1 grid-cols-[minmax(0,1fr)_440px] gap-6 xl:grid-cols-[minmax(0,1fr)_440px]">
        <section
          aria-label="Gravador"
          className="flex min-h-[560px] flex-col justify-between overflow-hidden rounded-3xl bg-dark p-8 text-paper"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex h-[29px] items-center gap-2 rounded-full bg-dark-soft px-3.5 text-xs font-medium text-on-dark">
              <span className="size-2 rounded-full bg-mint" aria-hidden />
              {pilula}
            </span>
            <span role="timer" className="font-mono text-[15px] font-medium text-on-dark tabular-nums">
              {formatarDuracao(segundos)}
            </span>
          </div>

          <ConteudoDaGravacao registro={registro} tamanho="web" barras={BARRAS_NA_WEB} />

          <div className="flex items-center justify-between gap-4 border-t border-white/8 pt-4">
            <div className="flex items-center gap-3">
              <Button
                variant="onDark"
                size="sm"
                className="rounded-full"
                disabled={fase === "repouso" || fase === "pedindo-permissao"}
                onClick={descartar}
              >
                Descartar
              </Button>
              {gravando ? (
                <Button variant="primary" size="sm" className="rounded-full" icon={Square} onClick={finalizar}>
                  Finalizar captura
                </Button>
              ) : (
                <Button
                  variant="primary"
                  size="sm"
                  className="rounded-full"
                  icon={Mic}
                  disabled={!podeGravar}
                  onClick={gravar}
                >
                  Começar a gravar
                </Button>
              )}
            </div>
            <ul aria-label="O que a IA identifica" className="flex flex-wrap justify-end gap-2">
              {["Valor", "Local", "Pagamento"].map((campo) => (
                <li key={campo} className="rounded-full bg-dark-soft px-3 py-1.5 text-[11.5px] text-on-dark-strong">
                  {campo}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <PainelDeRevisao registro={registro} />
      </div>
    </div>
  );
}
