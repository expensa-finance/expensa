import { ChevronLeft } from "lucide-react";
import { foco } from "../../utils/estilos";
import { Link, Outlet, useMatches } from "react-router";
import { Money } from "../ui/money";
import { formatarDuracao } from "../../utils/formatters";
import { Logo } from "./logo";

// Brilho menta radial do design (#6FD9AE a 14% no centro, some na borda).
const brilho = "pointer-events-none absolute -z-10 rounded-full bg-radial from-mint/14 to-mint/0 to-70%";

const exemplo = [
  ["Categoria", "Mercado"],
  ["Local", "Bom Preço"],
  ["Pagamento", "Crédito"],
] as const;

/** Coluna da esquerda na web: marca, chamada e um exemplo de registro por voz. */
function Vitrine() {
  return (
    <section className="relative isolate hidden flex-col justify-between overflow-hidden px-16 py-12 lg:flex lg:w-[48.4%] lg:shrink-0">
      <div className={`${brilho} top-55 -left-30 size-160`} aria-hidden />
      <Logo tone="dark" size="lg" />

      <div className="flex flex-col gap-7">
        <p className="flex items-center gap-2.5 text-[11px] font-semibold tracking-[1.6px] text-mint">
          <span className="h-0.5 w-6 bg-mint" aria-hidden />
          REGISTRO DE DESPESAS POR VOZ
        </p>
        {/* Slogan da vitrine, não um cabeçalho: vem antes do <h1> da tela e quebraria a ordem dos níveis. */}
        <p className="max-w-3xl font-display text-[46px] leading-[1.1] font-semibold tracking-[-1.6px] text-paper">
          Fale o que pagou. O resto fica organizado.
        </p>
        <p className="max-w-[520px] text-[15.5px] leading-normal text-on-dark-soft">
          Do latim expensa — “o que foi pago”. Transcrição em português com extração automática de valor, local,
          categoria e pagamento.
        </p>

        <figure className="flex w-full max-w-[520px] flex-col gap-4 rounded-[20px] border border-white/8 bg-dark-soft p-[22px]">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 rounded-full bg-dark px-2.5 py-[5px] text-[11px] font-medium text-on-dark">
              <span className="size-1.5 rounded-full bg-mint" aria-hidden />
              Exemplo ao vivo · {formatarDuracao(7)}
            </span>
            <Money value={42.9} tone="mint" />
          </div>
          <blockquote className="font-display text-[17px] leading-snug font-medium text-on-dark-strong">
            “Gastei quarenta e dois reais e noventa no mercado Bom Preço no crédito”
          </blockquote>
          <figcaption className="flex flex-wrap gap-2">
            {exemplo.map(([chave, valor]) => (
              <span key={chave} className="flex items-center gap-[5px] rounded-lg bg-dark px-2.5 py-[5px] text-[10.5px]">
                <span className="text-on-dark-soft">{chave}</span>
                <span className="font-mono font-medium text-on-dark-strong">{valor}</span>
              </span>
            ))}
          </figcaption>
        </figure>
      </div>

      <p className="text-xs text-on-dark-muted">© {new Date().getFullYear()} Expensa</p>
    </section>
  );
}

/**
 * Layout escuro de Entrar e Criar conta. No celular, a tela cheia com a
 * marca no topo; na web, a vitrine à esquerda e o formulário num cartão à
 * direita. A tela (A3) entra no `<Outlet />`: título, subtítulo e formulário.
 * No celular, o conteúdo fica centralizado na vertical, abaixo da marca. Na web,
 * o cartão fica no centro da coluna da direita, com largura máxima de 448 px.
 */
export function AuthLayout() {
  // Rotas com `handle: { voltarPara }` trocam a marca do topo (só no celular) por um botão de voltar.
  const voltarPara = useMatches().find((m) => (m.handle as { voltarPara?: string } | undefined)?.voltarPara)
    ?.handle as { voltarPara: string } | undefined;

  return (
    <div className="relative isolate flex min-h-dvh overflow-hidden bg-dark text-paper">
      <div className={`${brilho} top-0 -left-36 size-120 lg:hidden`} aria-hidden />
      <Vitrine />

      <main className="flex w-full flex-col pt-safe pb-safe lg:flex-1 lg:items-center lg:justify-center lg:border-l lg:border-white/8 lg:px-18 lg:py-12">
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-6 pt-9 pb-6 lg:flex-none lg:rounded-3xl lg:border lg:border-white/8 lg:bg-dark-soft lg:p-9">
          {voltarPara ? (
            <Link
              to={voltarPara.voltarPara}
              aria-label="Voltar"
              className={`flex size-11 items-center justify-center rounded-full bg-dark-soft text-paper ${foco} lg:hidden`}
            >
              <ChevronLeft className="size-5" aria-hidden />
            </Link>
          ) : (
            <Logo tone="dark" somenteMarca className="lg:hidden" />
          )}
          {/* No celular, o conteúdo fica centralizado na altura que sobra abaixo da marca. */}
          <div className="flex flex-1 flex-col justify-center gap-5 lg:flex-none">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
}
