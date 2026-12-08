import type { ReactNode } from "react";

type Props = {
  rotulo: string;
  /** Valor já formatado, ou "—" quando não se aplica. */
  valor: string;
  detalhe: ReactNode;
};

/** Uma das colunas da direita do cartão global ("Disponível", "Previsão de fechamento"). */
export function IndicadorDoOrcamento({ rotulo, valor, detalhe }: Props) {
  return (
    <div className="flex min-w-0 flex-col gap-[5px]">
      <dt className="text-[10px] font-semibold tracking-[1px] text-on-dark-muted uppercase">{rotulo}</dt>
      <dd className="flex flex-col gap-[5px]">
        <span className="font-mono text-xl font-medium tracking-[-0.6px] whitespace-nowrap text-on-dark-strong">{valor}</span>
        <span className="text-[11.5px] text-on-dark-soft">{detalhe}</span>
      </dd>
    </div>
  );
}
