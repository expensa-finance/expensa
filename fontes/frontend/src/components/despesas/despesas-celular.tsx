import { useId, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { Button } from "../ui/button";
import { Chip } from "../ui/chip";
import { Input } from "../ui/input";
import { Money } from "../ui/money";
import { ErroAoCarregar } from "../feedback/erro-ao-carregar";
import { ListaCarregando } from "../feedback/lista-carregando";
import { LinhaDespesa } from "./linha-despesa";
import { SeletorDeMes } from "./seletor-de-mes";
import { ChipsDeCategoria } from "./chips-de-categoria";
import { SemResultados } from "./sem-resultados";
import { formaPagamentoRotulo, formaPagamentoSchema, type Transacao } from "../../schemas/transacao";
import type { DadosDeDespesas } from "../../services/use-dados-despesas";
import { foco } from "../../utils/estilos";
import { formatarDiaRelativo, formatarHora, formatarNomeDoMes } from "../../utils/formatters";
import { agruparPorDia, contarLancamentos, rotuloPagamento, somarValores } from "../../utils/resumo-despesas";

/** "8:12 · Alimentação · Crédito" (lista do celular). */
function detalheCelular(t: Transacao): string {
  return [formatarHora(t.dataHora), t.categoria.nome, rotuloPagamento(t)].filter(Boolean).join(" · ");
}

export function DespesasCelular({ dados }: { dados: DadosDeDespesas }) {
  const { mes, definirMes, filtros, temFiltro, despesas, filtradas, resumo, carregando, erro, tentarDeNovo } = dados;
  const [buscaAberta, setBuscaAberta] = useState(filtros.busca !== "");
  const [pagamentoAberto, setPagamentoAberto] = useState(filtros.formaPagamento !== undefined);
  const idBusca = useId();
  const idPagamento = useId();

  function alternarBusca() {
    // Fechar a busca também limpa o texto, para não esconder despesas sem a pessoa ver.
    if (buscaAberta) filtros.definirBusca("");
    setBuscaAberta(!buscaAberta);
  }

  return (
    <div className="flex flex-1 flex-col pt-safe">
      <header className="flex items-center justify-between gap-3 px-5 pt-2.5">
        <div className="flex flex-col gap-[3px]">
          <h1 className="font-display text-[26px] font-semibold tracking-[-0.6px]">Despesas</h1>
          <p className="text-xs text-text-secondary">
            {carregando ? "Carregando…" : `${contarLancamentos(resumo.quantidade)} em ${formatarNomeDoMes(mes)}`}
          </p>
        </div>
        <Button
          variant="secondary"
          size="icon"
          icon={buscaAberta ? X : Search}
          iconClassName="size-[17px]"
          aria-label={buscaAberta ? "Fechar busca" : "Buscar despesa"}
          aria-expanded={buscaAberta}
          aria-controls={idBusca}
          onClick={alternarBusca}
        />
      </header>

      <div className="flex flex-1 flex-col gap-[18px] px-5 pt-5 pb-4">
        <div className="flex items-center gap-2.5">
          <SeletorDeMes mes={mes} aoMudar={definirMes} className="flex-1" />
          <button
            type="button"
            onClick={() => setPagamentoAberto(!pagamentoAberto)}
            aria-expanded={pagamentoAberto}
            aria-controls={idPagamento}
            aria-label="Filtrar por forma de pagamento"
            className={`relative grid size-11 shrink-0 place-items-center rounded-control bg-accent text-paper transition-colors hover:bg-accent/90 ${foco}`}
          >
            <SlidersHorizontal className="size-4" aria-hidden />
            {filtros.formaPagamento && (
              <span className="absolute top-2 right-2 size-2 rounded-full bg-mint ring-2 ring-accent" aria-hidden />
            )}
          </button>
        </div>

        {buscaAberta && (
          <form role="search" id={idBusca} onSubmit={(evento) => evento.preventDefault()}>
            <Input
              type="search"
              icon={Search}
              label="Buscar local ou valor"
              hideLabel
              placeholder="Buscar local ou valor..."
              value={filtros.busca}
              onChange={(evento) => filtros.definirBusca(evento.target.value)}
              enterKeyHint="search"
              autoFocus
            />
          </form>
        )}

        {pagamentoAberto && (
          <div id={idPagamento} role="group" aria-label="Forma de pagamento" className="-mx-5 flex gap-2 overflow-x-auto px-5 py-1 [scrollbar-width:none]">
            <Chip size="sm" variant="outline" selected={!filtros.formaPagamento} onClick={() => filtros.definirPagamento(undefined)}>
              Todas as formas
            </Chip>
            {formaPagamentoSchema.options.map((forma) => (
              <Chip
                key={forma}
                size="sm"
                variant="outline"
                selected={filtros.formaPagamento === forma}
                onClick={() => filtros.definirPagamento(forma)}
              >
                {formaPagamentoRotulo[forma]}
              </Chip>
            ))}
          </div>
        )}

        {/* Rolagem lateral dos chips até a borda da tela, como no design. */}
        {despesas.length > 0 && (
          <div className="-mx-5 overflow-x-auto px-5 py-1 [scrollbar-width:none]">
            <ChipsDeCategoria dados={dados} comContagem={false} />
          </div>
        )}

        {erro ? (
          <ErroAoCarregar titulo="Não foi possível carregar as despesas" erro={erro} aoTentarDeNovo={tentarDeNovo} />
        ) : carregando ? (
          <ListaCarregando rotulo="Carregando despesas…" />
        ) : filtradas.length === 0 ? (
          <SemResultados dados={dados} className="flex-1 justify-center" />
        ) : (
          <>
            {agruparPorDia(filtradas).map((grupo) => (
              <section key={grupo.chave} aria-label={formatarDiaRelativo(grupo.dataHora)} className="flex flex-col gap-0.5">
                <div className="flex items-center justify-between border-b border-line pb-2">
                  <h2 className="font-display text-[13px] font-semibold">{formatarDiaRelativo(grupo.dataHora)}</h2>
                  <Money value={grupo.total} size="xs" tone="secondary" light />
                </div>
                <ul>
                  {grupo.itens.map((t) => (
                    <LinhaDespesa key={t.id} transacao={t} detalhe={detalheCelular(t)} className="py-2.5" />
                  ))}
                </ul>
              </section>
            ))}

            <div className="flex items-center justify-between rounded-2xl bg-tint px-4 py-3.5">
              <span className="text-[12.5px] text-text-secondary">{temFiltro ? "Total filtrado" : "Total do mês"}</span>
              <Money value={temFiltro ? somarValores(filtradas) : resumo.total} size="md" />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
