import { SeletorDeMes } from "../components/despesas/seletor-de-mes";
import { ErroAoCarregar } from "../components/feedback/erro-ao-carregar";
import { CartaoDeCategoria } from "../components/orcamento/cartao-de-categoria";
import { CartaoGlobal } from "../components/orcamento/cartao-global";
import { OrcamentoCarregando } from "../components/orcamento/orcamento-carregando";
import { useDadosDoOrcamento } from "../services/use-dados-orcamento";
import { useEhWeb } from "../services/use-eh-web";
import { formatarMesAno } from "../utils/formatters";
import { PERCENTUAL_DE_ALERTA } from "../utils/resumo-orcamento";

function contarComLimite(quantidade: number): string {
  if (quantidade === 0) return "Nenhuma categoria com limite";
  return quantidade === 1 ? "1 categoria ativa" : `${quantidade} categorias ativas`;
}

/**
 * Orçamento: meta global e limites por categoria. Só há frame web no design;
 * no celular os mesmos cartões ficam em uma coluna.
 */
export function Orcamento() {
  const { mes, definirMes, dados, erro, tentarDeNovo } = useDadosDoOrcamento();
  const ehWeb = useEhWeb();

  return (
    <div className="pt-safe">
      <div className="flex flex-col gap-[22px] px-5 pt-2.5 pb-4 lg:px-9 lg:py-7">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 flex-col gap-[3px]">
            <h1 className="font-display text-[26px] font-semibold tracking-[-0.7px]">Orçamento</h1>
            <p className="text-[12.5px] text-text-secondary">
              Metas mensais e ritmo de gastos em {formatarMesAno(mes).toLocaleLowerCase("pt-BR")}
            </p>
          </div>
          <SeletorDeMes mes={mes} aoMudar={definirMes} variante={ehWeb ? "web" : "celular"} />
        </header>

        {erro ? (
          <ErroAoCarregar titulo="Não foi possível carregar o orçamento" erro={erro} aoTentarDeNovo={tentarDeNovo} />
        ) : !dados ? (
          <OrcamentoCarregando />
        ) : (
          <>
            <CartaoGlobal mes={mes} resumo={dados.resumo} limite={dados.metas.limite} />
            <section aria-labelledby="titulo-limites" className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id="titulo-limites" className="font-display text-[17px] font-semibold">
                  Limites por categoria
                </h2>
                <p className="text-xs text-text-secondary">
                  {contarComLimite(dados.categorias.filter((c) => c.limite !== null).length)} · alertas em{" "}
                  {PERCENTUAL_DE_ALERTA}% do teto
                </p>
              </div>
              <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {dados.categorias.map((item) => (
                  <CartaoDeCategoria key={item.categoria.id} item={item} />
                ))}
              </ul>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
