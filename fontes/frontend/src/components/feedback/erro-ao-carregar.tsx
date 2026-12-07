import { RotateCcw } from "lucide-react";
import { mensagemDeErro } from "../../utils/api";
import { Button } from "../ui/button";

type Props = {
  /** O que não carregou, por exemplo "Não foi possível carregar as despesas". */
  titulo: string;
  erro: unknown;
  aoTentarDeNovo: () => void;
  className?: string;
};

/** Falha ao buscar os dados: mensagem em pt-BR e botão para tentar de novo. */
export function ErroAoCarregar({ titulo, erro, aoTentarDeNovo, className = "" }: Props) {
  return (
    <div role="alert" className={`flex flex-col items-start gap-3 rounded-card bg-tint p-5 ${className}`}>
      <div className="flex flex-col gap-1">
        <p className="font-display text-[15px] font-semibold">{titulo}</p>
        <p className="text-[13px] text-text-secondary">{mensagemDeErro(erro)}</p>
      </div>
      <Button variant="secondary" size="sm" icon={RotateCcw} onClick={aoTentarDeNovo}>
        Tentar de novo
      </Button>
    </div>
  );
}
