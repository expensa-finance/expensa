import { useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate } from "react-router";
import { ArrowRight, Mic, Search } from "lucide-react";
import { Card } from "../components/ui/card";
import { Chip } from "../components/ui/chip";
import { Input } from "../components/ui/input";
import { Money } from "../components/ui/money";
import { ProgressBar } from "../components/ui/progress-bar";
import { Waveform } from "../components/ui/waveform";
import { Logo } from "../components/layout/logo";
import { ErroAoCarregar, Esqueleto } from "../components/despesas/estados";
import { GlifoCategoria } from "../components/despesas/icone-categoria";
import { LinhaDespesa } from "../components/despesas/linha-despesa";
import { PilulaVariacao } from "../components/despesas/pilula-variacao";
import { SeletorDeMes } from "../components/despesas/seletor-de-mes";
import { formaPagamentoRotulo, type Transacao } from "../schemas/transacao";
import { useMediaQuery } from "../services/use-media-query";
import { useMesSelecionado } from "../services/use-mes-selecionado";
import { useOrcamentoQuery } from "../services/use-orcamento-query";
import { useUsuario } from "../services/use-sessao";
import { useTransacoesQuery } from "../services/use-transacoes-query";
import {
  formatarDataExtenso,
  formatarDataHoraRelativa,
  formatarDuracaoExtenso,
  formatarMesAno,
  formatarMoeda,
  formatarNomeDoMes,
  somarMeses,
} from "../utils/formatters";
import {
  gastosPorCategoria,
  gastosPorDiaDaSemana,
  resumirMes,
  somenteDespesas,
  variacaoMensal,
  type ResumoDoMes,
} from "../utils/resumo-despesas";

/** Quantas despesas aparecem em "Últimas despesas". */
const ULTIMAS_NO_CELULAR = 4;
const ULTIMAS_NA_WEB = 6;
/** Categorias no rodapé do gráfico e nos filtros da lista da web. */
const CATEGORIAS_NO_GRAFICO = 4;
const CATEGORIAS_NOS_FILTROS = 3;

const foco = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint-mid";

// ------------------------------------------------------------------ dados

/** Tudo o que a tela precisa, buscado uma vez e repassado às duas versões (celular e web). */
function useDadosDoInicio() {
  const { mes, definirMes, ehMesAtual } = useMesSelecionado();
  const mesAnterior = somarMeses(mes, -1);
  const doMes = useTransacoesQuery({ mes });
  const doMesAnterior = useTransacoesQuery({ mes: mesAnterior });
  const orcamento = useOrcamentoQuery(mes);

  const despesas = somenteDespesas(doMes.data ?? []);
  return {
    mes,
    definirMes,
    ehMesAtual,
    mesAnterior,
    despesas,
    resumo: resumirMes(despesas, mes),
    // Sem o mês anterior (carregando ou com erro), a pílula some em vez de travar a tela.
    variacao: doMesAnterior.data ? variacaoMensal(despesas, doMesAnterior.data, mes) : null,
    limite: orcamento.data?.limite ?? null,
    carregando: doMes.isPending,
    erro: doMes.error,
    tentarDeNovo: () => void doMes.refetch(),
  };
}

type Dados = ReturnType<typeof useDadosDoInicio>;

function saudacao(agora = new Date()): string {
  const hora = agora.getHours();
  if (hora < 12) return "Bom dia";
  if (hora < 18) return "Boa tarde";
  return "Boa noite";
}

function primeiroNome(nome: string): string {
  return nome.trim().split(/\s+/)[0];
}

/** "Alimentação · hoje, 08:12" (celular). */
function detalheCelular(t: Transacao): string {
  return `${t.categoria.nome} · ${formatarDataHoraRelativa(t.dataHora).toLocaleLowerCase("pt-BR")}`;
}

/** "Alimentação · Crédito · Nubank 4421" (web). */
function detalheWeb(t: Transacao): string {
  const pagamento = t.formaPagamento ? formaPagamentoRotulo[t.formaPagamento] : null;
  return [t.categoria.nome, pagamento, t.conta].filter(Boolean).join(" · ");
}

// ------------------------------------------------------------ orçamento

/** Barra do limite e o texto embaixo dela ("R$ 1.157,40 disponíveis · limite R$ 3.000"). */
function BarraDoLimite({ resumo, limite, tom }: { resumo: ResumoDoMes; limite: number | null; tom: "claro" | "escuro" }) {
  const escuro = tom === "escuro";
  if (limite === null) {
    return (
      <p className={`text-xs ${escuro ? "text-on-dark-soft" : "text-text-secondary"}`}>
        Sem limite para este mês.{" "}
        <Link
          to="/app/orcamento"
          className={`font-semibold underline-offset-4 hover:underline ${escuro ? "text-mint" : "text-accent"} ${foco}`}
        >
          Definir limite
        </Link>
      </p>
    );
  }

  const restante = limite - resumo.total;
  return (
    <>
      <ProgressBar
        value={resumo.total}
        max={limite}
        size="md"
        tone={escuro ? "mint" : "ink"}
        surface={escuro ? "dark" : "light"}
        label={`${formatarMoeda(resumo.total)} gastos de ${formatarMoeda(limite)}`}
      />
      <div className="flex items-baseline justify-between gap-3">
        <span className={`text-xs lg:text-[12.5px] ${escuro ? "text-on-dark-soft" : "text-text-secondary"}`}>
          {restante >= 0
            ? `${formatarMoeda(restante)} disponíveis`
            : `${formatarMoeda(-restante)} acima do limite`}
        </span>
        <span className={`font-mono text-[11px] lg:text-[11.5px] ${escuro ? "text-on-dark-muted" : "text-text-tertiary"}`}>
          limite {formatarMoeda(limite, { centavos: false })}
        </span>
      </div>
    </>
  );
}

// -------------------------------------------------------------- celular

function InicioCelular({ dados }: { dados: Dados }) {
  const usuario = useUsuario();
  const { mes, mesAnterior, despesas, resumo, variacao, limite, carregando, erro, tentarDeNovo } = dados;

  return (
    <div className="flex flex-col pt-safe">
      <header className="flex flex-col gap-3 px-5 pt-4">
        <div className="flex items-center justify-between">
          <Logo />
          <span
            className="grid size-10 place-items-center rounded-full bg-ink font-display text-base font-semibold text-mint"
            aria-hidden
          >
            {usuario.nome.charAt(0).toLocaleUpperCase("pt-BR")}
          </span>
        </div>
        <div className="flex flex-col gap-[3px]">
          <p className="text-xs tracking-[0.2px] text-text-secondary">{formatarDataExtenso(new Date())}</p>
          <h1 className="font-display text-[22px] font-semibold">
            {saudacao()}, {primeiroNome(usuario.nome)}
          </h1>
        </div>
      </header>

      <div className="flex flex-col gap-[26px] px-5 pt-[26px] pb-4">
        {erro ? (
          <ErroAoCarregar erro={erro} aoTentarDeNovo={tentarDeNovo} />
        ) : (
          <>
            <section aria-labelledby="gasto-do-mes" className="flex flex-col gap-3.5">
              <div className="flex items-center justify-between gap-3">
                <h2 id="gasto-do-mes" className="text-[13px] text-text-secondary">
                  Gasto em {formatarNomeDoMes(mes)}
                </h2>
                {variacao !== null && <PilulaVariacao variacao={variacao} mesAnterior={mesAnterior} />}
              </div>
              {carregando ? (
                <Esqueleto className="h-12 w-60" />
              ) : (
                <Money value={resumo.total} size="display" />
              )}
              {!carregando && <BarraDoLimite resumo={resumo} limite={limite} tom="claro" />}
            </section>

            <section aria-labelledby="ultimas-despesas" className="flex flex-col gap-1">
              <div className="flex items-center justify-between border-b border-line pb-2.5">
                <h2 id="ultimas-despesas" className="font-display text-[15px] font-semibold">
                  Últimas despesas
                </h2>
                <Link
                  to="/app/despesas"
                  className={`relative rounded-full text-xs font-medium text-text-secondary after:absolute after:-inset-3 after:content-[''] hover:text-text-primary ${foco}`}
                >
                  Ver tudo
                </Link>
              </div>
              <ListaDasUltimas despesas={despesas} carregando={carregando} quantidade={ULTIMAS_NO_CELULAR} mes={mes}>
                {(t) => <LinhaDespesa key={t.id} transacao={t} detalhe={detalheCelular(t)} />}
              </ListaDasUltimas>
            </section>
          </>
        )}

        <Link
          to="/app/registrar"
          className={`flex items-center gap-3.5 rounded-card bg-dark px-[18px] py-4 transition-colors hover:bg-dark/90 ${foco}`}
        >
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-dark-soft" aria-hidden>
            <Mic className="size-5 text-mint" />
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
            <span className="font-display text-base font-semibold text-paper">Falar uma despesa</span>
            <span className="truncate text-[11.5px] text-on-dark-soft">Valor, local e forma de pagamento</span>
          </span>
          <Waveform bars={5} height={20} gap="sm" className="[&>span]:w-[3px]" />
        </Link>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------- web

function InicioWeb({ dados }: { dados: Dados }) {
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
        <ErroAoCarregar erro={erro} aoTentarDeNovo={tentarDeNovo} />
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

/** Busca da barra do topo: leva para Despesas já filtrada. */
function BuscaDeDespesas({ mes, ehMesAtual }: { mes: string; ehMesAtual: boolean }) {
  const navigate = useNavigate();
  const [busca, setBusca] = useState("");

  function buscar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const params = new URLSearchParams();
    if (busca.trim()) params.set("busca", busca.trim());
    if (!ehMesAtual) params.set("mes", mes);
    const query = params.toString();
    navigate(`/app/despesas${query ? `?${query}` : ""}`);
  }

  return (
    <form role="search" onSubmit={buscar} className="w-60">
      <Input
        type="search"
        size="sm"
        icon={Search}
        label="Buscar despesa"
        hideLabel
        placeholder="Buscar despesa..."
        value={busca}
        onChange={(evento) => setBusca(evento.target.value)}
        enterKeyHint="search"
      />
    </form>
  );
}

function CartaoDoGasto({ dados }: { dados: Dados }) {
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

/**
 * Atalho para o registro por voz. O design mostra o painel já gravando; a
 * gravação é da A4 (`/app/registrar`), então aqui ele fica em repouso e leva
 * para lá, com um exemplo do que falar.
 */
function PainelDeVoz() {
  const campos = ["Valor", "Categoria", "Local", "Pagamento"];
  return (
    <Card as="section" variant="dark" padding="lg" aria-labelledby="painel-de-voz" className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-[7px] rounded-full bg-dark-soft px-3 py-1.5 text-[11.5px] font-medium text-on-dark">
          <span className="size-[7px] rounded-full bg-mint" aria-hidden />
          <span id="painel-de-voz">Registro por voz</span>
        </span>
        <Link
          to="/app/registrar"
          className={`inline-flex items-center gap-[7px] rounded-full bg-accent px-3.5 py-2 text-xs font-semibold text-paper transition-colors hover:bg-accent/90 ${foco}`}
        >
          <Mic className="size-3" aria-hidden />
          Falar despesa
        </Link>
      </div>
      <p className="font-display text-[22px] leading-snug font-medium tracking-[-0.4px] text-on-dark-strong">
        <span className="text-on-dark-soft">Experimente: </span>
        “Gastei quarenta e dois reais e noventa no mercado Bom Preço no crédito”
      </p>
      <Waveform bars={52} height={42} />
      <ul aria-label="O que a IA identifica" className="flex flex-wrap gap-2">
        {campos.map((campo) => (
          <li key={campo} className="rounded-field bg-dark-soft px-3 py-[7px] text-[11px] text-on-dark-soft">
            {campo}
          </li>
        ))}
      </ul>
    </Card>
  );
}

function CartaoDosGraficos({ dados }: { dados: Dados }) {
  const { despesas, resumo, carregando } = dados;
  const porDia = gastosPorDiaDaSemana(despesas);
  const maiorDia = Math.max(...porDia.map((d) => d.total));
  const categorias = gastosPorCategoria(despesas).slice(0, CATEGORIAS_NO_GRAFICO);

  return (
    <Card as="section" padding="lg" aria-labelledby="graficos" className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <h2 id="graficos" className="font-display text-base font-semibold">
          Gastos por dia e categoria
        </h2>
        {!carregando && resumo.quantidade > 0 && (
          <span className="font-mono text-[11.5px] text-text-tertiary">
            média {formatarMoeda(resumo.mediaDiaria, { centavos: false })}/dia
          </span>
        )}
      </div>

      {carregando ? (
        <Esqueleto className="h-[300px]" />
      ) : resumo.quantidade === 0 ? (
        <p className="py-10 text-center text-[13px] text-text-secondary">Nenhuma despesa neste mês.</p>
      ) : (
        <>
          <ul aria-label="Total por dia da semana" className="flex h-[140px] items-end gap-3 pt-2">
            {porDia.map((dia) => {
              const destaque = dia.total === maiorDia;
              return (
                <li key={dia.rotulo} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                  <span
                    className={`w-full rounded-lg ${destaque ? "bg-accent" : "bg-ink/12"}`}
                    style={{ height: `${maiorDia > 0 ? Math.max(4, (dia.total / maiorDia) * 108) : 4}px` }}
                    aria-hidden
                  />
                  <span className={`text-[11px] ${destaque ? "font-semibold text-accent" : "text-text-tertiary"}`} aria-hidden>
                    {dia.rotulo}
                  </span>
                  <span className="sr-only">
                    {dia.nome}: {formatarMoeda(dia.total)}
                  </span>
                </li>
              );
            })}
          </ul>

          <ul aria-label="Total por categoria" className="flex flex-col gap-3 border-t border-line pt-3.5">
            {categorias.map(({ categoria, total }, i) => (
              <li key={categoria.id} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2 text-[13px] font-medium">
                    <GlifoCategoria categoria={categoria.nome} className="size-3.5 text-text-secondary" />
                    {categoria.nome}
                  </span>
                  <Money value={total} size="xs" tone="secondary" light />
                </div>
                <ProgressBar
                  value={total}
                  max={resumo.total}
                  size="xs"
                  tone={i === 0 ? "accent" : "muted"}
                  label={`${categoria.nome}: ${formatarMoeda(total)} de ${formatarMoeda(resumo.total)}`}
                />
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}

function CartaoDasUltimas({ dados }: { dados: Dados }) {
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

// -------------------------------------------------------------- comuns

function ListaDasUltimas({
  despesas,
  carregando,
  quantidade,
  mes,
  children,
}: {
  despesas: Transacao[];
  carregando: boolean;
  quantidade: number;
  mes: string;
  children: (t: Transacao) => ReactNode;
}) {
  if (carregando) {
    return (
      <div className="flex flex-col gap-3 py-3" aria-busy>
        {Array.from({ length: 3 }, (_, i) => (
          <Esqueleto key={i} className="h-10" />
        ))}
        <span className="sr-only">Carregando despesas…</span>
      </div>
    );
  }
  if (despesas.length === 0) {
    return (
      <p className="py-6 text-center text-[13px] text-text-secondary">
        Nenhuma despesa em {formatarNomeDoMes(mes)}.{" "}
        <Link to="/app/registrar" className={`font-semibold text-accent underline-offset-4 hover:underline ${foco}`}>
          Registrar a primeira
        </Link>
      </p>
    );
  }
  return <ul>{despesas.slice(0, quantidade).map(children)}</ul>;
}

/** Início (celular) e Visão geral (web, a partir de `lg`). */
export function Inicio() {
  const dados = useDadosDoInicio();
  const ehWeb = useMediaQuery("(min-width: 1024px)");
  return ehWeb ? <InicioWeb dados={dados} /> : <InicioCelular dados={dados} />;
}
