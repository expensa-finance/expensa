import { useId, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { Download, Mic, Search, SlidersHorizontal, X } from "lucide-react";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { Chip } from "../components/ui/chip";
import { Input } from "../components/ui/input";
import { Money } from "../components/ui/money";
import { ErroAoCarregar, Esqueleto } from "../components/despesas/estados";
import { IconeCategoria } from "../components/despesas/icone-categoria";
import { LinhaDespesa } from "../components/despesas/linha-despesa";
import { SeletorDeMes } from "../components/despesas/seletor-de-mes";
import {
  formaPagamentoRotulo,
  formaPagamentoSchema,
  type FormaPagamento,
  type Transacao,
} from "../schemas/transacao";
import { useCategoriasQuery } from "../services/use-categorias-query";
import { useMediaQuery } from "../services/use-media-query";
import { useMesSelecionado } from "../services/use-mes-selecionado";
import { useTransacoesQuery } from "../services/use-transacoes-query";
import { baixarArquivo, gerarCsvDespesas } from "../utils/exportar-csv";
import {
  formatarDataHoraRelativa,
  formatarDiaRelativo,
  formatarHora,
  formatarMesAno,
  formatarMoeda,
  formatarNomeDoMes,
  somarMeses,
} from "../utils/formatters";
import {
  agruparPorDia,
  descreverOrigem,
  descreverVariacao,
  filtrarTransacoes,
  gastosPorCategoria,
  resumirMes,
  somarValores,
  somenteDespesas,
  variacaoMensal,
} from "../utils/resumo-despesas";

const foco = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint-mid";

const formasDePagamento = formaPagamentoSchema.options;

// ------------------------------------------------------------------ dados

/**
 * Filtros guardados na URL (`?categoria=1&pagamento=PIX&busca=uber`), para
 * sobreviverem ao recarregar e para a busca da Visão geral cair aqui já filtrada.
 */
function useFiltros() {
  const [params, setParams] = useSearchParams();
  const categoria = Number(params.get("categoria"));
  const pagamento = formaPagamentoSchema.safeParse(params.get("pagamento"));

  function definir(chave: "categoria" | "pagamento" | "busca", valor: string | null) {
    setParams(
      (anteriores) => {
        const proximos = new URLSearchParams(anteriores);
        if (valor) proximos.set(chave, valor);
        else proximos.delete(chave);
        return proximos;
      },
      { replace: true },
    );
  }

  return {
    categoriaId: Number.isInteger(categoria) && categoria > 0 ? categoria : undefined,
    formaPagamento: pagamento.success ? pagamento.data : undefined,
    busca: params.get("busca") ?? "",
    definirCategoria: (id: number | undefined) => definir("categoria", id ? String(id) : null),
    definirPagamento: (forma: FormaPagamento | undefined) => definir("pagamento", forma ?? null),
    definirBusca: (texto: string) => definir("busca", texto || null),
    limpar: () => {
      setParams(
        (anteriores) => {
          const proximos = new URLSearchParams(anteriores);
          ["categoria", "pagamento", "busca"].forEach((chave) => proximos.delete(chave));
          return proximos;
        },
        { replace: true },
      );
    },
  };
}

/**
 * Busca o mês inteiro e filtra aqui: a lista de um mês é pequena, o filtro
 * responde na hora e os contadores dos chips ("Alimentação (9)") saem da
 * mesma lista. Se um dia os meses ficarem grandes, os filtros podem ir para
 * a API (`categoriaId` e `busca` já existem no contrato).
 */
function useDadosDeDespesas() {
  const { mes, definirMes } = useMesSelecionado();
  const filtros = useFiltros();
  const mesAnterior = somarMeses(mes, -1);
  const doMes = useTransacoesQuery({ mes });
  const doMesAnterior = useTransacoesQuery({ mes: mesAnterior });
  const categoriasQuery = useCategoriasQuery();

  const despesas = somenteDespesas(doMes.data ?? []);
  const filtradas = filtrarTransacoes(despesas, filtros);

  // Chips: as categorias do mês, das com mais lançamentos para as com menos.
  const categorias = gastosPorCategoria(despesas)
    .sort((a, b) => b.quantidade - a.quantidade)
    .map(({ categoria, quantidade }) => ({ ...categoria, quantidade }));
  // A categoria escolhida continua visível mesmo sem lançamentos no mês (ex.: depois de trocar o mês).
  const escolhida = categoriasQuery.data?.find((c) => c.id === filtros.categoriaId);
  if (escolhida && !categorias.some((c) => c.id === escolhida.id)) {
    categorias.push({ id: escolhida.id, nome: escolhida.nome, quantidade: 0 });
  }

  return {
    mes,
    definirMes,
    mesAnterior,
    filtros,
    temFiltro: filtros.categoriaId !== undefined || filtros.formaPagamento !== undefined || filtros.busca.trim() !== "",
    despesas,
    filtradas,
    categorias,
    resumo: resumirMes(despesas, mes),
    variacao: doMesAnterior.data ? variacaoMensal(despesas, doMesAnterior.data, mes) : null,
    carregando: doMes.isPending,
    erro: doMes.error,
    tentarDeNovo: () => void doMes.refetch(),
  };
}

type Dados = ReturnType<typeof useDadosDeDespesas>;

function contarLancamentos(quantidade: number): string {
  return `${quantidade} ${quantidade === 1 ? "lançamento" : "lançamentos"}`;
}

function rotuloPagamento(t: Transacao): string | null {
  return t.formaPagamento ? formaPagamentoRotulo[t.formaPagamento] : null;
}

/** "8:12 · Alimentação · Crédito" (lista do celular). */
function detalheCelular(t: Transacao): string {
  return [formatarHora(t.dataHora), t.categoria.nome, rotuloPagamento(t)].filter(Boolean).join(" · ");
}

function exportarCsv(transacoes: Transacao[], mes: string) {
  baixarArquivo(`despesas-${mes}.csv`, gerarCsvDespesas(transacoes));
}

// ---------------------------------------------------------------- comuns

function ChipsDeCategoria({ dados, comContagem, className = "" }: { dados: Dados; comContagem: boolean; className?: string }) {
  const { categorias, filtros, resumo } = dados;
  const rotulo = (nome: string, quantidade: number) => (comContagem ? `${nome} (${quantidade})` : nome);
  return (
    <div role="group" aria-label="Filtrar por categoria" className={`flex gap-2 ${className}`}>
      <Chip selected={filtros.categoriaId === undefined} onClick={() => filtros.definirCategoria(undefined)}>
        {rotulo("Todos", resumo.quantidade)}
      </Chip>
      {categorias.map((c) => (
        <Chip key={c.id} selected={filtros.categoriaId === c.id} onClick={() => filtros.definirCategoria(c.id)}>
          {rotulo(c.nome, c.quantidade)}
        </Chip>
      ))}
    </div>
  );
}

/** Nada para mostrar: mês sem despesas ou filtros que não acham nada. */
function SemResultados({ dados }: { dados: Dados }) {
  const { temFiltro, filtros, mes } = dados;
  if (temFiltro) {
    return (
      <div className="flex flex-col items-center gap-3 py-12 text-center">
        <p className="text-[13.5px] text-text-secondary">Nenhuma despesa encontrada com esses filtros.</p>
        <Button variant="secondary" size="sm" icon={X} onClick={filtros.limpar}>
          Limpar filtros
        </Button>
      </div>
    );
  }
  return (
    <div className="flex flex-col items-center gap-3 py-12 text-center">
      <p className="text-[13.5px] text-text-secondary">Nenhuma despesa em {formatarNomeDoMes(mes)}.</p>
      <Link
        to="/app/registrar"
        className={`inline-flex items-center gap-2 rounded-box bg-accent px-4 py-2.5 text-[13px] font-medium text-paper transition-colors hover:bg-accent/90 ${foco}`}
      >
        <Mic className="size-4" aria-hidden />
        Falar uma despesa
      </Link>
    </div>
  );
}

function CarregandoLista() {
  return (
    <div className="flex flex-col gap-3" aria-busy>
      {Array.from({ length: 5 }, (_, i) => (
        <Esqueleto key={i} className="h-12" />
      ))}
      <span className="sr-only">Carregando despesas…</span>
    </div>
  );
}

// -------------------------------------------------------------- celular

function DespesasCelular({ dados }: { dados: Dados }) {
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
    <div className="flex flex-col pt-safe">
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

      <div className="flex flex-col gap-[18px] px-5 pt-5 pb-4">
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
            {formasDePagamento.map((forma) => (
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
          <ErroAoCarregar erro={erro} aoTentarDeNovo={tentarDeNovo} />
        ) : carregando ? (
          <CarregandoLista />
        ) : filtradas.length === 0 ? (
          <SemResultados dados={dados} />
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

// ------------------------------------------------------------------- web

function DespesasWeb({ dados }: { dados: Dados }) {
  const { mes, definirMes, filtros, filtradas, resumo, carregando, erro, tentarDeNovo } = dados;

  return (
    <div className="flex flex-col gap-5 px-9 py-7">
      <header className="flex items-center justify-between gap-6">
        <div className="flex min-w-0 flex-col gap-[3px]">
          <h1 className="font-display text-[26px] font-semibold tracking-[-0.7px]">Despesas</h1>
          <p className="truncate text-[12.5px] text-text-secondary">
            {carregando
              ? "Carregando…"
              : `${contarLancamentos(resumo.quantidade)} em ${formatarMesAno(mes).toLocaleLowerCase("pt-BR")} · ${formatarMoeda(resumo.total)} no total`}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2.5">
          <form role="search" onSubmit={(evento) => evento.preventDefault()} className="w-60">
            <Input
              type="search"
              size="sm"
              icon={Search}
              label="Buscar local ou valor"
              hideLabel
              placeholder="Buscar local ou valor..."
              value={filtros.busca}
              onChange={(evento) => filtros.definirBusca(evento.target.value)}
              enterKeyHint="search"
            />
          </form>
          <SeletorDeMes mes={mes} aoMudar={definirMes} variante="web" />
          <Button
            variant="secondary"
            size="sm"
            icon={Download}
            iconClassName="size-3.5"
            disabled={carregando || filtradas.length === 0}
            onClick={() => exportarCsv(filtradas, mes)}
          >
            Exportar CSV
          </Button>
        </div>
      </header>

      {erro ? (
        <ErroAoCarregar erro={erro} aoTentarDeNovo={tentarDeNovo} />
      ) : (
        <>
          <Indicadores dados={dados} />

          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              {!carregando && resumo.quantidade > 0 && <ChipsDeCategoria dados={dados} comContagem className="flex-wrap" />}
            </div>
            <FiltroDePagamento valor={filtros.formaPagamento} aoMudar={filtros.definirPagamento} />
          </div>

          <TabelaDeDespesas dados={dados} />
        </>
      )}
    </div>
  );
}

function Indicadores({ dados }: { dados: Dados }) {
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
            className={`text-[10.5px] font-semibold tracking-[1.1px] uppercase ${escuro ? "text-on-dark-soft" : "text-text-tertiary"}`}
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

/** "Pagamento: Todos": `<select>` nativo com cara de pílula. */
function FiltroDePagamento({
  valor,
  aoMudar,
}: {
  valor: FormaPagamento | undefined;
  aoMudar: (forma: FormaPagamento | undefined) => void;
}) {
  const id = useId();
  return (
    <div
      className={`relative flex h-[31px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[12.5px] font-medium transition-colors focus-within:border-accent ${
        valor ? "border-transparent bg-accent text-paper" : "border-line bg-card text-text-secondary hover:bg-tint"
      }`}
    >
      <SlidersHorizontal className="size-[13px] shrink-0" aria-hidden />
      <label htmlFor={id}>Pagamento:</label>
      <select
        id={id}
        value={valor ?? ""}
        onChange={(evento) => {
          const forma = formaPagamentoSchema.safeParse(evento.target.value);
          aoMudar(forma.success ? forma.data : undefined);
        }}
        className="cursor-pointer appearance-none bg-transparent font-medium outline-none [&>option]:text-text-primary"
      >
        <option value="">Todos</option>
        {formasDePagamento.map((forma) => (
          <option key={forma} value={forma}>
            {formaPagamentoRotulo[forma]}
          </option>
        ))}
      </select>
    </div>
  );
}

/** Larguras das colunas, na proporção do design (1120 px de tabela). */
const colunas = [
  { titulo: "Estabelecimento", largura: "w-[34%]" },
  { titulo: "Categoria", largura: "w-[14%]" },
  { titulo: "Pagamento", largura: "w-[18%]" },
  { titulo: "Origem", largura: "w-[11%]" },
  { titulo: "Data", largura: "w-[12%]" },
  { titulo: "Valor", largura: "w-[11%]" },
];

// Espaço entre colunas e margem nas pontas, como no design (gap 16, padding 24).
const celula = "px-2 first:pl-6 last:pr-6";

function TabelaDeDespesas({ dados }: { dados: Dados }) {
  const { filtradas, carregando } = dados;

  return (
    <Card padding="none" className="overflow-hidden rounded-[20px]">
      <table className="w-full table-fixed text-left">
        <colgroup>
          {colunas.map(({ titulo, largura }) => (
            <col key={titulo} className={largura} />
          ))}
        </colgroup>
        <thead className="border-b border-line bg-tint">
          <tr>
            {colunas.map(({ titulo }) => (
              <th
                key={titulo}
                scope="col"
                className={`${celula} py-3.5 text-[10.5px] font-semibold tracking-[1px] text-text-secondary uppercase ${titulo === "Valor" ? "text-right" : ""}`}
              >
                {titulo}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {carregando ? (
            <tr>
              <td colSpan={colunas.length} className="p-6">
                <CarregandoLista />
              </td>
            </tr>
          ) : filtradas.length === 0 ? (
            <tr>
              <td colSpan={colunas.length}>
                <SemResultados dados={dados} />
              </td>
            </tr>
          ) : (
            filtradas.map((t) => (
              <tr key={t.id} className="border-b border-line last:border-b-0">
                <td className={`${celula} py-[13px]`}>
                  <span className="flex min-w-0 items-center gap-3">
                    <IconeCategoria categoria={t.categoria.nome} size="xs" />
                    <span className="truncate text-[13.5px] font-medium">{t.descricao}</span>
                  </span>
                </td>
                <td className={celula}>
                  <Badge>{t.categoria.nome}</Badge>
                </td>
                <td className={`${celula} truncate text-[12.5px] text-text-secondary`}>
                  {[rotuloPagamento(t), t.conta].filter(Boolean).join(" · ") || "—"}
                </td>
                <td className={celula}>
                  <span
                    className={`inline-flex items-center gap-[5px] font-mono text-[11px] whitespace-nowrap ${t.origem === "AUDIO" ? "text-accent" : "text-text-tertiary"}`}
                  >
                    {t.origem === "AUDIO" && <Mic className="size-3" aria-hidden />}
                    {descreverOrigem(t)}
                  </span>
                </td>
                <td className={`${celula} text-xs whitespace-nowrap text-text-secondary`}>
                  {formatarDataHoraRelativa(t.dataHora)}
                </td>
                <td className={`${celula} text-right`}>
                  <Money value={t.valor} size="sm" />
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </Card>
  );
}

/** Despesas: lista agrupada por dia no celular e tabela na web (a partir de `lg`). */
export function Despesas() {
  const dados = useDadosDeDespesas();
  const ehWeb = useMediaQuery("(min-width: 1024px)");
  return ehWeb ? <DespesasWeb dados={dados} /> : <DespesasCelular dados={dados} />;
}
