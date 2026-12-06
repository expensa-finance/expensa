import { Button } from "../ui/button";

type Props = Readonly<{
  titulo: string;
  texto: string;
  /** Texto do botão e o que ele faz. */
  acao: string;
  aoClicar: () => void;
}>;

/** Aviso com um caminho de saída (link inválido, item que não existe mais). Para falha de rede, use `ErroAoCarregar`. */
export function Aviso({ titulo, texto, acao, aoClicar }: Props) {
  return (
    <div role="alert" className="flex flex-col items-start gap-3 rounded-card bg-tint p-5">
      <div className="flex flex-col gap-1">
        <p className="font-display text-[15px] font-semibold">{titulo}</p>
        <p className="text-[13px] text-text-secondary">{texto}</p>
      </div>
      <Button variant="secondary" size="sm" onClick={aoClicar}>
        {acao}
      </Button>
    </div>
  );
}
