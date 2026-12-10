import { RotateCcw } from "lucide-react";
import { Button } from "../ui/button";
import { Waveform } from "../ui/waveform";
import { useMediaQuery } from "../../services/use-media-query";
import type { RegistroPorVoz } from "../../services/use-registro-por-voz";
import { FRASE_DE_EXEMPLO, rotuloDoTentarDeNovo } from "./rotulos";

type Props = {
  registro: RegistroPorVoz;
  tamanho: "celular" | "web";
  /** Quantas barras o waveform desenha (a mesma quantidade passada a `useRegistroPorVoz`). */
  barras: number;
};

/** Frase de apoio sob o título, por fase. Enquanto grava não há transcrição: ela só chega depois do envio. */
function legenda(registro: RegistroPorVoz): string {
  switch (registro.fase) {
    case "repouso":
      return registro.online
        ? "Exemplo do que você pode dizer. Toque no botão para começar."
        : "Sem conexão. Conecte-se à internet para registrar por voz.";
    case "pedindo-permissao":
      return "Permita o uso do microfone no navegador.";
    case "gravando":
      return "Ouvindo… diga o valor, o local e a forma de pagamento.";
    case "enviando":
      return "Enviando o áudio.";
    case "processando":
      return registro.demorando
        ? "Está demorando um pouco mais que o normal. Pode continuar nesta tela."
        : "Isso leva alguns segundos.";
    case "rascunho":
      return "Confira os dados ao lado.";
    case "erro":
      return registro.erro?.mensagem ?? "";
  }
}

/** O texto grande, o waveform e o botão de tentar de novo: o miolo da tela escura, igual no celular e na web. */
export function ConteudoDaGravacao({ registro, tamanho, barras }: Props) {
  const { fase, niveis, erro } = registro;
  const web = tamanho === "web";
  // As barras que seguem o volume do microfone se mexem por código, não por CSS: o `motion-reduce:` não as alcança.
  const reduzirMovimento = useMediaQuery("(prefers-reduced-motion: reduce)");

  const titulo = (() => {
    if (fase === "enviando") return "Enviando o áudio…";
    if (fase === "processando") return "Entendendo sua despesa…";
    if (fase === "erro") return "Não foi possível registrar";
    if (fase === "rascunho") {
      const transcricao = registro.mensagem?.rascunho?.transcricao;
      return transcricao ? `“${transcricao}”` : "Despesa entendida";
    }
    return `“${FRASE_DE_EXEMPLO}”`;
  })();

  const comExemplo = fase === "repouso" || fase === "pedindo-permissao" || fase === "gravando";
  // Ouvindo sem os níveis do microfone: onda. Depois de finalizar, enquanto o áudio sobe e a IA trabalha: pulso.
  const animacao =
    fase === "enviando" || fase === "processando" ? "pulse" : fase === "gravando" && !niveis ? "wave" : undefined;

  return (
    <div className={`flex flex-col ${web ? "gap-7" : "gap-11"}`}>
      <div className="flex flex-col gap-1.5">
        <p
          className={`font-display font-medium text-on-dark-strong ${
            web ? "text-[32px] leading-[42px] tracking-[-0.7px]" : "text-[26px] leading-[35px] tracking-[-0.5px]"
          } ${comExemplo && fase !== "gravando" ? "text-on-dark-strong/90" : ""}`}
        >
          {titulo}
        </p>
        <p
          role={fase === "erro" ? "alert" : undefined}
          className={`text-[13px] ${fase === "erro" ? "text-danger-on-dark" : "text-on-dark-muted"}`}
        >
          {legenda(registro)}
        </p>
      </div>

      {fase === "erro" ? (
        erro && (
          <div>
            <Button variant="onDark" size="sm" icon={RotateCcw} onClick={registro.tentarDeNovo}>
              {rotuloDoTentarDeNovo[erro.acao]}
            </Button>
          </div>
        )
      ) : (
        <Waveform
          levels={fase === "gravando" && !reduzirMovimento ? niveis : undefined}
          bars={barras}
          height={web ? 76 : 72}
          gap={web ? "lg" : "sm"}
          animation={animacao}
        />
      )}
    </div>
  );
}
