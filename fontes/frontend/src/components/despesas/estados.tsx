import { RotateCcw } from "lucide-react";
import { mensagemDeErro } from "../../utils/api";
import { Button } from "../ui/button";

/** Bloco cinza no lugar de um conteúdo que ainda está carregando. */
export function Esqueleto({ className = "" }: { className?: string }) {
  return <span className={`block animate-pulse rounded-box bg-ink/8 motion-reduce:animate-none ${className}`} aria-hidden />;
}

type ErroProps = {
  erro: unknown;
  aoTentarDeNovo: () => void;
  className?: string;
};

/** Falha ao buscar os dados: mensagem em pt-BR e botão para tentar de novo. */
export function ErroAoCarregar({ erro, aoTentarDeNovo, className = "" }: ErroProps) {
  return (
    <div role="alert" className={`flex flex-col items-start gap-3 rounded-card bg-tint p-5 ${className}`}>
      <div className="flex flex-col gap-1">
        <p className="font-display text-[15px] font-semibold">Não foi possível carregar as despesas</p>
        <p className="text-[13px] text-text-secondary">{mensagemDeErro(erro)}</p>
      </div>
      <Button variant="secondary" size="sm" icon={RotateCcw} onClick={aoTentarDeNovo}>
        Tentar de novo
      </Button>
    </div>
  );
}
