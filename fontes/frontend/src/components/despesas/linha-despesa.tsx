import type { Transacao } from "../../schemas/transacao";
import { Money } from "../ui/money";
import { IconeCategoria } from "./icone-categoria";

const variantes = {
  celular: { linha: "gap-3 py-3", icone: "md", nome: "text-sm" },
  web: { linha: "gap-3.5 border-b border-line py-2.5", icone: "sm", nome: "text-[13.5px]" },
} as const;

type Props = {
  transacao: Transacao;
  /** Linha de baixo, já formatada (ex.: "Alimentação · hoje, 08:12"). */
  detalhe: string;
  /** Data à esquerda do valor, só na web (ex.: "Hoje, 08:12"). */
  quando?: string;
  variante?: keyof typeof variantes;
  className?: string;
};

/** Uma despesa numa lista: ícone da categoria, estabelecimento, detalhe e valor. Renderiza um `<li>`. */
export function LinhaDespesa({ transacao, detalhe, quando, variante = "celular", className = "" }: Props) {
  const v = variantes[variante];
  return (
    <li className={`flex items-center ${v.linha} ${className}`}>
      <IconeCategoria categoria={transacao.categoria.nome} size={v.icone} />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className={`truncate font-medium ${v.nome}`}>{transacao.descricao}</span>
        <span className="truncate text-[11.5px] text-text-secondary">{detalhe}</span>
      </div>
      {quando && <span className="shrink-0 text-xs whitespace-nowrap text-text-secondary">{quando}</span>}
      <Money value={transacao.valor} size="sm" />
    </li>
  );
}
