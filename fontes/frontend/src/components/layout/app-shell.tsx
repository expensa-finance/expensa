import { Link, NavLink, Outlet, useMatches } from "react-router";
import { ChartPie, House, Mic, Receipt, Wallet, type LucideIcon } from "lucide-react";
import { useUsuario } from "../../services/use-sessao";
import { foco } from "../../utils/estilos";
import { BotaoSair } from "../auth/botao-sair";
import { Logo } from "./logo";

type ItemNavegacao = {
  para: string;
  rotulo: string;
  icone: LucideIcon;
  /** Aparece na barra inferior do celular. A sidebar da web mostra todos. */
  noCelular: boolean;
};

const itens: ItemNavegacao[] = [
  { para: "/app", rotulo: "Início", icone: House, noCelular: true },
  { para: "/app/registrar", rotulo: "Registrar por voz", icone: Mic, noCelular: false },
  { para: "/app/despesas", rotulo: "Despesas", icone: Receipt, noCelular: true },
  { para: "/app/relatorios", rotulo: "Relatórios", icone: ChartPie, noCelular: true },
  { para: "/app/orcamento", rotulo: "Orçamento", icone: Wallet, noCelular: false },
];

/**
 * `handle` das rotas filhas de `/app`. Com `semBarraInferior`, a tela ocupa
 * o celular inteiro (fluxo de gravação, A4). A sidebar da web continua.
 */
export type HandleDaRota = { semBarraInferior?: boolean };

function Sidebar() {
  const usuario = useUsuario();
  return (
    <aside className="sticky top-0 hidden h-dvh w-62 shrink-0 flex-col gap-6 border-r border-line bg-card px-5 pt-7 pb-6 lg:flex">
      <Link to="/app" className={`self-start rounded-box px-1 ${foco}`} aria-label="Expensa, ir para o início">
        <Logo />
      </Link>

      <Link
        to="/app/registrar"
        className={`flex h-12 items-center justify-center gap-2.5 rounded-control bg-accent px-4 font-display text-sm font-semibold text-paper transition-colors hover:bg-accent/90 ${foco}`}
      >
        <Mic className="size-[17px]" aria-hidden />
        Falar despesa
      </Link>

      <nav aria-label="Principal" className="flex flex-1 flex-col gap-1">
        {itens.map(({ para, rotulo, icone: Icone }) => (
          <NavLink
            key={para}
            to={para}
            end={para === "/app"}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-box px-3.5 py-[11px] text-[13.5px] transition-colors ${foco} ${
                isActive ? "bg-accent-soft font-semibold text-accent" : "font-medium text-text-secondary hover:bg-tint"
              }`
            }
          >
            <Icone className="size-[17px] shrink-0" aria-hidden />
            {rotulo}
          </NavLink>
        ))}
      </nav>

      <div className="flex items-center gap-2.5 rounded-control bg-tint p-3">
        <span
          className="grid size-[34px] shrink-0 place-items-center rounded-full bg-dark font-display text-sm font-semibold text-mint"
          aria-hidden
        >
          {usuario.nome.charAt(0).toLocaleUpperCase("pt-BR")}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate text-[12.5px] font-semibold">{usuario.nome}</span>
          <span className="truncate font-mono text-[10.5px] text-text-secondary">{usuario.email}</span>
        </div>
        <BotaoSair variant="secondary" />
      </div>
    </aside>
  );
}

function BarraInferior() {
  return (
    <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-40 pb-safe lg:hidden">
      <div className="px-4 pb-3">
        <div className="flex h-14 items-center gap-1 rounded-[28px] bg-card/85 p-1.5 backdrop-blur-xl">
          {itens
            .filter((item) => item.noCelular)
            .map(({ para, rotulo, icone: Icone }) => (
              <NavLink
                key={para}
                to={para}
                end={para === "/app"}
                className={({ isActive }) =>
                  `flex h-11 flex-1 flex-col items-center justify-center gap-[3px] rounded-[22px] text-[10px] font-medium transition-colors ${foco} ${
                    isActive ? "bg-accent-soft text-accent" : "text-text-secondary hover:text-text-primary"
                  }`
                }
              >
                <Icone className="size-[18px]" aria-hidden />
                {rotulo}
              </NavLink>
            ))}
        </div>
      </div>
    </nav>
  );
}

/**
 * Layout das telas logadas: sidebar fixa na web (`lg:`) e barra inferior
 * flutuante no celular. Cada tela cuida do próprio cabeçalho e do `pt-safe`.
 * O `<main>` é uma coluna flex com a altura da tela: uma tela com `flex-1`
 * ocupa o que sobra (para centralizar um estado vazio, por exemplo).
 */
export function AppShell() {
  const matches = useMatches();
  const comBarra = !matches.some((m) => (m.handle as HandleDaRota | undefined)?.semBarraInferior);

  return (
    <div className="min-h-dvh lg:flex">
      <Sidebar />
      {/* No celular, o espaço de baixo evita que a barra cubra o fim da tela (56 + 12 px). */}
      <main className={`flex min-h-dvh min-w-0 flex-1 flex-col ${comBarra ? "pb-[calc(68px+env(safe-area-inset-bottom))] lg:pb-0" : ""}`}>
        <Outlet />
      </main>
      {comBarra && <BarraInferior />}
    </div>
  );
}
