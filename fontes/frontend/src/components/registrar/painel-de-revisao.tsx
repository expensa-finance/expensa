import type { ReactNode } from "react";
import { Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "../ui/badge";
import { Esqueleto } from "../feedback/esqueleto";
import type { RegistroPorVoz } from "../../services/use-registro-por-voz";
import { formatarPercentual } from "../../utils/formatters";
import { FormularioDeRevisao } from "./formulario-de-revisao";

/**
 * Cartão "Revisar lançamento" ao lado do gravador (só na web). Fica vazio até
 * a IA terminar; depois mostra o formulário. Ao salvar, avisa com um toast e
 * deixa o gravador pronto para a próxima despesa.
 */
export function PainelDeRevisao({ registro }: Readonly<{ registro: RegistroPorVoz }>) {
  const { fase, mensagem, gravacao, reiniciar } = registro;
  const rascunho = fase === "rascunho" ? mensagem?.rascunho : null;
  const trabalhando = fase === "enviando" || fase === "processando";

  let conteudo: ReactNode;
  if (rascunho) {
    conteudo = (
      <FormularioDeRevisao
        key={rascunho.id}
        rascunho={rascunho}
        variante="web"
        audio={gravacao?.audio ?? null}
        aoSalvar={(transacao) => {
          toast.success(`Despesa salva: ${transacao.descricao}`);
          reiniciar();
        }}
      />
    );
  } else if (trabalhando) {
    conteudo = (
      <div className="flex flex-col gap-3" aria-hidden>
        <Esqueleto className="h-[102px] rounded-card" />
        <Esqueleto className="h-6 w-2/3" />
        <Esqueleto className="h-[68px]" />
        <Esqueleto className="h-[68px]" />
      </div>
    );
  } else {
    conteudo = (
      <div className="flex flex-col items-start gap-3 rounded-card bg-tint p-5">
        <Sparkles className="size-5 text-accent" aria-hidden />
        <p className="text-[13px] text-text-secondary">
          Assim que você terminar de falar, o valor, o local, a categoria e a forma de pagamento aparecem aqui
          para você conferir antes de salvar.
        </p>
      </div>
    );
  }

  return (
    <section aria-labelledby="revisar-lancamento" className="flex flex-col gap-5 rounded-3xl bg-card p-7">
      <div className="flex items-center justify-between gap-3">
        <h2 id="revisar-lancamento" className="font-display text-[17px] font-semibold">
          Revisar lançamento
        </h2>
        {rascunho?.confianca != null && (
          <Badge variant="soft" size="md" icon={Sparkles}>
            {formatarPercentual(rascunho.confianca)} confiança
          </Badge>
        )}
      </div>

      {conteudo}
    </section>
  );
}
