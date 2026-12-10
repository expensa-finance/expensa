import { Link } from "react-router";
import { ChevronRight } from "lucide-react";
import { Esqueleto } from "../feedback/esqueleto";
import { ProgressBar } from "../ui/progress-bar";
import type { EstadoDoLimite } from "../../services/use-dados-inicio";
import { useMesSelecionado } from "../../services/use-mes-selecionado";
import { foco } from "../../utils/estilos";
import { formatarMoeda } from "../../utils/formatters";
import type { ResumoDoMes } from "../../utils/resumo-despesas";

/** Barra do limite e o texto embaixo dela ("R$ 1.157,40 disponíveis · limite R$ 3.000"). */
export function BarraDoLimite({ resumo, limite, tom }: { resumo: ResumoDoMes; limite: EstadoDoLimite; tom: "claro" | "escuro" }) {
  const escuro = tom === "escuro";
  // O Orçamento abre no mesmo mês do Início. No celular, é por aqui que se chega nele.
  const { mes, ehMesAtual } = useMesSelecionado();
  const orcamento = { pathname: "/app/orcamento", search: ehMesAtual ? "" : `?mes=${mes}` };
  const texto = `text-xs ${escuro ? "text-on-dark-soft" : "text-text-secondary"}`;
  const acao = `font-semibold whitespace-nowrap underline-offset-4 hover:underline ${escuro ? "text-mint" : "text-accent"} ${foco}`;

  if (limite.situacao === "carregando") {
    return <Esqueleto className={`h-4 w-48 ${escuro ? "bg-white/8" : ""}`} />;
  }
  if (limite.situacao === "erro") {
    return (
      <p role="status" className={texto}>
        Não foi possível carregar o limite.{" "}
        <button type="button" onClick={limite.tentarDeNovo} className={acao}>
          Tentar de novo
        </button>{" "}
        ·{" "}
        <Link to={orcamento} className={acao}>
          Ver orçamento
        </Link>
      </p>
    );
  }

  const { valor } = limite;
  if (valor === null) {
    return (
      <p className={texto}>
        Sem limite para este mês.{" "}
        <Link to={orcamento} className={acao}>
          Definir limite
        </Link>
      </p>
    );
  }

  const restante = valor - resumo.total;
  // Sem centavos como no design ("R$ 3.000"), a não ser que a meta tenha centavos.
  const limiteFormatado = formatarMoeda(valor, { centavos: !Number.isInteger(valor) });
  return (
    <>
      <ProgressBar
        value={resumo.total}
        max={valor}
        size="md"
        tone={escuro ? "mint" : "ink"}
        surface={escuro ? "dark" : "light"}
        label={`${formatarMoeda(resumo.total)} gastos de ${formatarMoeda(valor)}`}
      />
      <div className="flex items-baseline justify-between gap-3">
        <span className={`text-xs lg:text-[12.5px] ${escuro ? "text-on-dark-soft" : "text-text-secondary"}`}>
          {restante >= 0
            ? `${formatarMoeda(restante)} disponíveis`
            : `${formatarMoeda(-restante)} acima do limite`}
        </span>
        {/* O `after` amplia a área de toque para 44px sem mudar o desenho. */}
        <Link
          to={orcamento}
          aria-label={`Limite ${limiteFormatado}: ver orçamento`}
          className={`relative inline-flex shrink-0 items-center gap-0.5 font-mono text-[11px] underline-offset-4 after:absolute after:-inset-x-2 after:-inset-y-3.5 after:content-[''] hover:underline lg:text-[11.5px] ${escuro ? "text-on-dark-muted" : "text-text-secondary"} ${foco}`}
        >
          limite {limiteFormatado}
          <ChevronRight className="size-3" aria-hidden />
        </Link>
      </div>
    </>
  );
}
