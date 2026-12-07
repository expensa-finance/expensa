import { useState } from "react";
import { Link } from "react-router";
import { ArrowRight } from "lucide-react";
import { Card } from "../ui/card";
import { Chip } from "../ui/chip";
import { LinhaDespesa } from "../despesas/linha-despesa";
import { ListaDasUltimas } from "./lista-das-ultimas";
import type { Transacao } from "../../schemas/transacao";
import type { DadosDoInicio } from "../../services/use-dados-inicio";
import { foco } from "../../utils/estilos";
import { formatarDataHoraRelativa } from "../../utils/formatters";
import { gastosPorCategoria, rotuloPagamento } from "../../utils/resumo-despesas";

/** Quantas despesas aparecem em "Últimas despesas" na web. */
const ULTIMAS_NA_WEB = 6;
/** Categorias nos filtros da lista. */
const CATEGORIAS_NOS_FILTROS = 3;

/** "Alimentação · Crédito · Nubank 4421" (web). */
function detalheWeb(t: Transacao): string {
  return [t.categoria.nome, rotuloPagamento(t), t.conta].filter(Boolean).join(" · ");
}

export function CartaoDasUltimas({ dados }: { dados: DadosDoInicio }) {
  const { mes, ehMesAtual, despesas, carregando } = dados;
  const [categoriaId, setCategoriaId] = useState<number | null>(null);
  // Filtros: as categorias com mais lançamentos no mês.
  const filtros = gastosPorCategoria(despesas)
    .sort((a, b) => b.quantidade - a.quantidade)
    .slice(0, CATEGORIAS_NOS_FILTROS)
    .map((g) => g.categoria);
  // Se a categoria escolhida sumiu (trocou o mês), volta para "Todos".
  const selecionada = filtros.some((c) => c.id === categoriaId) ? categoriaId : null;
  const lista = selecionada === null ? despesas : despesas.filter((t) => t.categoria.id === selecionada);
  const linkTodas = `/app/despesas${ehMesAtual ? "" : `?mes=${mes}`}`;

  return (
    <Card as="section" padding="lg" aria-labelledby="ultimas-despesas-web" className="flex flex-col gap-3.5">
      <div className="flex items-center justify-between gap-3">
        <h2 id="ultimas-despesas-web" className="font-display text-base font-semibold">
          Últimas despesas
        </h2>
        {filtros.length > 1 && (
          <div role="group" aria-label="Filtrar por categoria" className="flex flex-wrap justify-end gap-1.5">
            <Chip size="sm" variant="outline" selected={selecionada === null} onClick={() => setCategoriaId(null)}>
              Todos
            </Chip>
            {filtros.map((c) => (
              <Chip key={c.id} size="sm" variant="outline" selected={selecionada === c.id} onClick={() => setCategoriaId(c.id)}>
                {c.nome}
              </Chip>
            ))}
          </div>
        )}
      </div>

      <ListaDasUltimas despesas={lista} carregando={carregando} quantidade={ULTIMAS_NA_WEB} mes={mes}>
        {(t) => (
          <LinhaDespesa
            key={t.id}
            transacao={t}
            detalhe={detalheWeb(t)}
            quando={formatarDataHoraRelativa(t.dataHora)}
            variante="web"
          />
        )}
      </ListaDasUltimas>

      {lista.length > ULTIMAS_NA_WEB && (
        <Link
          to={linkTodas}
          className={`inline-flex items-center gap-1.5 self-start rounded-full py-1 text-[12.5px] font-medium text-accent underline-offset-4 hover:underline ${foco}`}
        >
          Ver todas as despesas
          <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      )}
    </Card>
  );
}
