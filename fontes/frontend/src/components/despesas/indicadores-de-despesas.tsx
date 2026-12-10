import { Card } from "../ui/card";
import { Esqueleto } from "../feedback/esqueleto";
import type { DadosDeDespesas } from "../../services/use-dados-despesas";
import { formatarDiaRelativo, formatarMoeda } from "../../utils/formatters";
import { descreverVariacao } from "../../utils/resumo-despesas";

export function IndicadoresDeDespesas({ dados }: { dados: DadosDeDespesas }) {
  const { resumo, variacao, mesAnterior, carregando } = dados;
  const maior = resumo.maior;
  const cartoes = [
    {
      rotulo: "Total do mês",
      valor: formatarMoeda(resumo.total),
      detalhe: variacao !== null ? descreverVariacao(variacao, mesAnterior) : "no mês",
      escuro: true,
    },
    {
      rotulo: "Lançamentos",
      valor: `${resumo.quantidade} ${resumo.quantidade === 1 ? "despesa" : "despesas"}`,
      detalhe: `${resumo.porVoz} por voz · ${resumo.manuais} ${resumo.manuais === 1 ? "manual" : "manuais"}`,
    },
    { rotulo: "Ticket médio", valor: formatarMoeda(resumo.ticketMedio), detalhe: "por lançamento" },
    {
      rotulo: "Maior gasto",
      valor: maior ? formatarMoeda(maior.valor) : "—",
      detalhe: maior
        ? `${maior.descricao} · ${formatarDiaRelativo(maior.dataHora).toLocaleLowerCase("pt-BR")}`
        : "nenhuma despesa",
    },
  ];

  return (
    <dl className="grid grid-cols-2 gap-4 xl:grid-cols-4">
      {cartoes.map(({ rotulo, valor, detalhe, escuro }) => (
        <Card
          key={rotulo}
          variant={escuro ? "dark" : "light"}
          padding="none"
          className="flex min-w-0 flex-col gap-2 rounded-cta px-5 py-[18px]"
        >
          <dt
            className={`text-[10.5px] font-semibold tracking-[1.1px] uppercase ${escuro ? "text-on-dark-soft" : "text-text-secondary"}`}
          >
            {rotulo}
          </dt>
          <dd className="flex flex-col gap-2">
            {carregando ? (
              <Esqueleto className={`h-[31px] w-36 ${escuro ? "bg-white/8" : ""}`} />
            ) : (
              <span
                className={`truncate font-mono text-2xl font-medium tracking-[-0.8px] ${escuro ? "text-paper" : "text-text-primary"}`}
              >
                {valor}
              </span>
            )}
            <span className={`truncate text-[11.5px] ${escuro ? "text-mint" : "text-text-secondary"}`}>
              {carregando ? " " : detalhe}
            </span>
          </dd>
        </Card>
      ))}
    </dl>
  );
}
