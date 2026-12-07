import type { ReactNode } from "react";
import { Link } from "react-router";
import { ListaCarregando } from "../feedback/lista-carregando";
import type { Transacao } from "../../schemas/transacao";
import { foco } from "../../utils/estilos";
import { formatarNomeDoMes } from "../../utils/formatters";

export function ListaDasUltimas({
  despesas,
  carregando,
  quantidade,
  mes,
  children,
}: {
  despesas: Transacao[];
  carregando: boolean;
  quantidade: number;
  mes: string;
  children: (t: Transacao) => ReactNode;
}) {
  if (carregando) {
    return (
      <ListaCarregando rotulo="Carregando despesas…" linhas={3} alturaDaLinha="h-10" className="py-3" />
    );
  }
  if (despesas.length === 0) {
    return (
      <p className="py-6 text-center text-[13px] text-text-secondary">
        Nenhuma despesa em {formatarNomeDoMes(mes)}.{" "}
        <Link to="/app/registrar" className={`font-semibold text-accent underline-offset-4 hover:underline ${foco}`}>
          Registrar a primeira
        </Link>
      </p>
    );
  }
  return <ul>{despesas.slice(0, quantidade).map(children)}</ul>;
}
