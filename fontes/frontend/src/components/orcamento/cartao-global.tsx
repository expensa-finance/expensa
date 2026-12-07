import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { Money } from "../ui/money";
import { ProgressBar } from "../ui/progress-bar";
import { IndicadorDoOrcamento } from "./indicador-do-orcamento";
import { chaveMes, formatarMoeda, formatarNomeDoMes } from "../../utils/formatters";
import type { ResumoDoOrcamento, Situacao } from "../../utils/resumo-orcamento";

const situacoes: Record<Situacao, { rotulo: string; cor: string; ponto: string; barra: "mint" | "dangerOnDark" }> = {
  normal: { rotulo: "Dentro da meta", cor: "text-mint", ponto: "bg-mint", barra: "mint" },
  alerta: { rotulo: "Perto do limite", cor: "text-mint", ponto: "bg-mint", barra: "mint" },
  estourado: { rotulo: "Acima da meta", cor: "text-danger-on-dark", ponto: "bg-danger-on-dark", barra: "dangerOnDark" },
};

/** "para os próximos 18 dias", "último dia do mês", "sobrou no mês". */
function detalheDoDisponivel(diasRestantes: number | null, mes: string): string {
  if (diasRestantes === null) return mes < chaveMes(new Date()) ? "sobrou no mês" : "para o mês todo";
  if (diasRestantes === 0) return "último dia do mês";
  return diasRestantes === 1 ? "para o próximo dia" : `para os próximos ${diasRestantes} dias`;
}

/** "economia estimada R$ 140" ou "R$ 1.364,40 acima do limite de R$ 3.000,00". */
function detalheDaPrevisao(folga: number | null, limite: number | null) {
  if (folga === null || limite === null) return "no ritmo atual";
  if (folga >= 0) return `economia estimada ${formatarMoeda(folga, { centavos: false })}`;
  return (
    <>
      <span className="font-medium text-danger-on-dark">{formatarMoeda(-folga)}</span> acima do limite de{" "}
      <span className="font-medium text-paper">{formatarMoeda(limite)}</span>
    </>
  );
}

type Props = {
  mes: string;
  resumo: ResumoDoOrcamento;
  /** Meta global do mês; `null` se não houver. */
  limite: number | null;
  /** Abre o formulário de metas; usado quando o mês não tem meta global. */
  aoDefinirMeta: () => void;
};

/** Gasto do mês contra a meta global, com o ritmo (limite diário e previsão) no mês atual. */
export function CartaoGlobal({ mes, resumo, limite, aoDefinirMeta }: Props) {
  const { gasto, uso, diasRestantes, limiteDiario, mediaDiaria, previsao, folgaPrevista } = resumo;
  const situacao = uso ? situacoes[uso.situacao] : null;
  const temIndicadores = uso !== null || previsao !== null;

  return (
    <Card
      as="section"
      variant="dark"
      padding="none"
      aria-label="Meta global"
      className="flex flex-col gap-6 px-5 py-6 min-[1400px]:flex-row min-[1400px]:items-center min-[1400px]:gap-8 min-[1400px]:px-7 min-[1400px]:py-[26px]"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-3.5">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-[11px] font-semibold tracking-[1.2px] text-on-dark-soft uppercase">
            Orçamento global · {formatarNomeDoMes(mes)}
          </h2>
          {uso && situacao && (
            <span className={`inline-flex items-center gap-[5px] rounded-full bg-dark-soft px-2.5 py-1 text-[11px] font-medium ${situacao.cor}`}>
              <span className={`size-1.5 rounded-full ${situacao.ponto}`} aria-hidden />
              {situacao.rotulo} · {uso.percentual}%
            </span>
          )}
        </div>
        <p className="flex flex-wrap items-baseline gap-x-3.5">
          <Money value={gasto} size="display" tone="paper" />
          <span className="font-mono text-[15px] text-on-dark-soft">
            {limite === null ? "sem meta para este mês" : `de ${formatarMoeda(limite)}`}
          </span>
        </p>
        {limite !== null && situacao && (
          <ProgressBar
            value={gasto}
            max={limite}
            size="lg"
            tone={situacao.barra}
            surface="dark"
            label={`${formatarMoeda(gasto)} gastos de ${formatarMoeda(limite)}`}
          />
        )}
        {limite === null && (
          <Button variant="mint" size="sm" onClick={aoDefinirMeta} className="self-start">
            Definir meta
          </Button>
        )}
      </div>

      {temIndicadores && (
        <dl className="grid grid-cols-2 gap-x-4 gap-y-5 border-t border-white/8 pt-5 sm:flex sm:gap-7 min-[1400px]:border-t-0 min-[1400px]:border-l min-[1400px]:pt-0 min-[1400px]:pl-7">
          {uso &&
            (uso.restante >= 0 ? (
              <IndicadorDoOrcamento
                rotulo="Disponível"
                valor={formatarMoeda(uso.restante)}
                detalhe={detalheDoDisponivel(diasRestantes, mes)}
              />
            ) : (
              <IndicadorDoOrcamento rotulo="Excedente" valor={formatarMoeda(-uso.restante)} detalhe="acima da meta" />
            ))}
          {uso && diasRestantes !== null && (
            <IndicadorDoOrcamento
              rotulo="Limite diário sugerido"
              valor={limiteDiario === null ? "—" : formatarMoeda(limiteDiario)}
              detalhe={`média atual ${formatarMoeda(mediaDiaria)}/dia`}
            />
          )}
          {previsao !== null && (
            <IndicadorDoOrcamento
              rotulo="Previsão de fechamento"
              valor={formatarMoeda(previsao)}
              detalhe={detalheDaPrevisao(folgaPrevista, limite)}
            />
          )}
        </dl>
      )}
    </Card>
  );
}
