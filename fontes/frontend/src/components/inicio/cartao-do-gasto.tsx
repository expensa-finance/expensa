import { Card } from "../ui/card";
import { Money } from "../ui/money";
import { Esqueleto } from "../feedback/esqueleto";
import { PilulaVariacao } from "../despesas/pilula-variacao";
import { BarraDoLimite } from "./barra-do-limite";
import type { DadosDoInicio } from "../../services/use-dados-inicio";
import { formatarDuracaoExtenso, formatarMoeda, formatarNomeDoMes } from "../../utils/formatters";

export function CartaoDoGasto({ dados }: { dados: DadosDoInicio }) {
  const { mes, mesAnterior, resumo, variacao, limite, carregando } = dados;
  const estatisticas = [
    { rotulo: "Média diária", valor: formatarMoeda(resumo.mediaDiaria) },
    { rotulo: "Por voz", valor: `${resumo.porVoz} de ${resumo.quantidade}` },
    { rotulo: "Tempo poupado", valor: formatarDuracaoExtenso(resumo.tempoPoupadoSegundos) },
  ];

  return (
    <Card as="section" variant="dark" padding="lg" aria-labelledby="gasto-do-mes-web" className="flex flex-col gap-[18px]">
      <div className="flex items-center justify-between gap-3">
        <h2 id="gasto-do-mes-web" className="text-[11px] font-semibold tracking-[1.2px] text-on-dark-soft uppercase">
          Gasto em {formatarNomeDoMes(mes)}
        </h2>
        {variacao !== null && <PilulaVariacao variacao={variacao} mesAnterior={mesAnterior} tom="escuro" />}
      </div>

      {carregando ? (
        <Esqueleto className="h-[52px] w-64 bg-white/8" />
      ) : (
        <>
          <Money value={resumo.total} size="display" tone="paper" />
          <BarraDoLimite resumo={resumo} limite={limite} tom="escuro" />
        </>
      )}

      <dl className="grid grid-cols-3 gap-4 border-t border-white/8 pt-3.5">
        {estatisticas.map(({ rotulo, valor }) => (
          <div key={rotulo} className="flex flex-col gap-[3px]">
            <dt className="text-[11px] text-on-dark-muted">{rotulo}</dt>
            <dd className="font-mono text-[13.5px] font-medium text-on-dark-strong">{carregando ? "—" : valor}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
