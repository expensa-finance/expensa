import { ErroAoCarregar } from "../feedback/erro-ao-carregar";
import { SeletorDeMes } from "../despesas/seletor-de-mes";
import { BuscaDeDespesas } from "./busca-de-despesas";
import { CartaoDoGasto } from "./cartao-do-gasto";
import { PainelDeVoz } from "./painel-de-voz";
import { CartaoDosGraficos } from "./cartao-dos-graficos";
import { CartaoDasUltimas } from "./cartao-das-ultimas";
import type { DadosDoInicio } from "../../services/use-dados-inicio";
import { formatarDataExtenso, formatarMesAno } from "../../utils/formatters";

export function InicioWeb({ dados }: { dados: DadosDoInicio }) {
  const { mes, definirMes, ehMesAtual, resumo, carregando, erro, tentarDeNovo } = dados;
  const contagem = carregando ? "" : ` · ${resumo.quantidade} ${resumo.quantidade === 1 ? "lançamento" : "lançamentos"}`;

  return (
    <div className="flex flex-col gap-[22px] px-9 py-7">
      <header className="flex items-center justify-between gap-6">
        <div className="flex min-w-0 flex-col gap-[3px]">
          <h1 className="font-display text-[26px] font-semibold tracking-[-0.7px]">Visão geral</h1>
          <p className="truncate text-[12.5px] text-text-secondary">
            {ehMesAtual ? formatarDataExtenso(new Date(), { comAno: true }) : formatarMesAno(mes)}
            {contagem}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2.5">
          <BuscaDeDespesas mes={mes} ehMesAtual={ehMesAtual} />
          <SeletorDeMes mes={mes} aoMudar={definirMes} variante="web" />
        </div>
      </header>

      {erro ? (
        <ErroAoCarregar titulo="Não foi possível carregar as despesas" erro={erro} aoTentarDeNovo={tentarDeNovo} />
      ) : (
        <>
          <div className="grid gap-5 xl:grid-cols-[420fr_680fr]">
            <CartaoDoGasto dados={dados} />
            <PainelDeVoz />
          </div>
          <div className="grid items-start gap-5 xl:grid-cols-[480fr_620fr]">
            <CartaoDosGraficos dados={dados} />
            <CartaoDasUltimas dados={dados} />
          </div>
        </>
      )}
    </div>
  );
}
