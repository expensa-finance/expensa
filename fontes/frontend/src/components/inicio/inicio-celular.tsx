import { Link } from "react-router";
import { Mic } from "lucide-react";
import { Money } from "../ui/money";
import { Waveform } from "../ui/waveform";
import { Logo } from "../layout/logo";
import { BotaoSair } from "../auth/botao-sair";
import { ErroAoCarregar } from "../feedback/erro-ao-carregar";
import { Esqueleto } from "../feedback/esqueleto";
import { LinhaDespesa } from "../despesas/linha-despesa";
import { PilulaVariacao } from "../despesas/pilula-variacao";
import { BarraDoLimite } from "./barra-do-limite";
import { ListaDasUltimas } from "./lista-das-ultimas";
import type { Transacao } from "../../schemas/transacao";
import type { DadosDoInicio } from "../../services/use-dados-inicio";
import { useUsuario } from "../../services/use-sessao";
import { foco } from "../../utils/estilos";
import { formatarDataExtenso, formatarDataHoraRelativa, formatarNomeDoMes } from "../../utils/formatters";

/** Quantas despesas aparecem em "Últimas despesas" no celular. */
const ULTIMAS_NO_CELULAR = 4;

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

export function InicioCelular({ dados }: { dados: DadosDoInicio }) {
  const usuario = useUsuario();
  const { mes, mesAnterior, despesas, resumo, variacao, limite, carregando, erro, tentarDeNovo } = dados;

  return (
    <div className="flex flex-col pt-safe">
      <header className="flex flex-col gap-3 px-5 pt-4">
        <div className="flex items-center justify-between">
          <Logo />
          <div className="flex items-center gap-2">
            <BotaoSair />
            <span
              className="grid size-10 place-items-center rounded-full bg-ink font-display text-base font-semibold text-mint"
              aria-hidden
            >
              {usuario.nome.charAt(0).toLocaleUpperCase("pt-BR")}
            </span>
          </div>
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
          <ErroAoCarregar titulo="Não foi possível carregar as despesas" erro={erro} aoTentarDeNovo={tentarDeNovo} />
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
