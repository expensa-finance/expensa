import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { Money } from "../ui/money";
import { Esqueleto } from "../feedback/esqueleto";
import type { DadosDeRelatorios } from "../../services/use-dados-relatorios";
import { formatarNomeDoMes, formatarPercentual } from "../../utils/formatters";

/** "↘ 12%  abaixo de fevereiro". Queda em menta (boa notícia); alta em cinza. */
function ComparacaoComMesAnterior({ variacao, mesAnterior }: { variacao: number; mesAnterior: string }) {
  const caiu = variacao < 0;
  const Icone = caiu ? ArrowDownRight : ArrowUpRight;
  const sentido = variacao === 0 ? "igual a" : caiu ? "abaixo de" : "acima de";
  return (
    <p className="flex items-center gap-2">
      <span
        className={`inline-flex items-center gap-1 rounded-full px-2 py-[3px] font-mono text-[10.5px] font-medium text-ink ${caiu ? "bg-mint/25" : "bg-tint-strong"}`}
      >
        <Icone className="size-2.5" aria-hidden />
        {formatarPercentual(Math.abs(variacao))}
      </span>
      <span className="text-[11.5px] text-text-secondary">
        {sentido} {formatarNomeDoMes(mesAnterior)}
      </span>
    </p>
  );
}

/** "TOTAL GASTO", o valor do mês e a comparação com o mês anterior. */
export function TotalGasto({ dados }: { dados: DadosDeRelatorios }) {
  const { resumo, variacao, mesAnterior, carregando } = dados;
  return (
    <section aria-labelledby="total-gasto" className="flex flex-col gap-2">
      <h2 id="total-gasto" className="text-[10px] font-semibold tracking-[1.2px] text-text-secondary uppercase">
        Total gasto
      </h2>
      {carregando ? <Esqueleto className="h-12 w-56" /> : <Money value={resumo.total} size="display" />}
      {!carregando && variacao !== null && <ComparacaoComMesAnterior variacao={variacao} mesAnterior={mesAnterior} />}
    </section>
  );
}
