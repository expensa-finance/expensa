import { Sparkles } from "lucide-react";
import { Esqueleto } from "../feedback/esqueleto";
import { Money } from "../ui/money";
import type { RegistroPorVoz } from "../../services/use-registro-por-voz";

/**
 * Cartão "Revisar lançamento" ao lado do gravador (só na web). Fica vazio até
 * a IA terminar. O formulário de revisão e o botão Salvar entram no passo 3.
 */
export function PainelDeRevisao({ registro }: { registro: RegistroPorVoz }) {
  const { fase, mensagem } = registro;
  const rascunho = mensagem?.rascunho;
  const trabalhando = fase === "enviando" || fase === "processando";

  return (
    <section aria-labelledby="revisar-lancamento" className="flex flex-col gap-5 rounded-3xl bg-card p-7">
      <h2 id="revisar-lancamento" className="font-display text-[17px] font-semibold">
        Revisar lançamento
      </h2>

      {fase === "rascunho" && rascunho ? (
        <div className="flex flex-col gap-2 rounded-card bg-tint px-5 py-[18px]">
          <p className="text-[10.5px] font-semibold tracking-[1.2px] text-text-secondary">VALOR DETECTADO</p>
          {rascunho.valor !== null ? (
            <Money value={rascunho.valor} size="display" />
          ) : (
            <p className="text-[13px] text-text-secondary">Não conseguimos ler o valor.</p>
          )}
        </div>
      ) : trabalhando ? (
        <div className="flex flex-col gap-3" aria-hidden>
          <Esqueleto className="h-[102px] rounded-card" />
          <Esqueleto className="h-6 w-2/3" />
          <Esqueleto className="h-[68px]" />
          <Esqueleto className="h-[68px]" />
        </div>
      ) : (
        <div className="flex flex-col items-start gap-3 rounded-card bg-tint p-5">
          <Sparkles className="size-5 text-accent" aria-hidden />
          <p className="text-[13px] text-text-secondary">
            Assim que você terminar de falar, o valor, o local, a categoria e a forma de pagamento aparecem aqui
            para você conferir antes de salvar.
          </p>
        </div>
      )}
    </section>
  );
}
