import { Link, Navigate, useNavigate, useSearchParams } from "react-router";
import { Check, Mic } from "lucide-react";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Card } from "../components/ui/card";
import { Money } from "../components/ui/money";
import { Aviso } from "../components/feedback/aviso";
import { ErroAoCarregar } from "../components/feedback/erro-ao-carregar";
import { Esqueleto } from "../components/feedback/esqueleto";
import { formaPagamentoRotulo, type Transacao } from "../schemas/transacao";
import { useEhWeb } from "../services/use-eh-web";
import { useTransacaoQuery } from "../services/use-transacao-query";
import { lerIdDaUrl } from "../utils/entrada-de-formulario";
import { foco } from "../utils/estilos";
import { formatarDataHoraRelativa, formatarDuracao } from "../utils/formatters";

function ResumoDaDespesa({ transacao }: { transacao: Transacao }) {
  const { descricao, categoria, valor, dataHora, conta, origem, duracaoAudioSegundos } = transacao;
  return (
    <Card padding="none" className="flex w-full max-w-[342px] flex-col px-[18px] pt-[18px] pb-4">
      <div className="flex items-center justify-between gap-3 pb-3.5">
        <p className="min-w-0 truncate text-[13.5px] font-medium">{descricao}</p>
        <Badge variant="tint">{categoria.nome}</Badge>
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-line pt-4 pb-3.5">
        <Money value={valor} size="xl" />
        <div className="flex flex-col items-end gap-[3px]">
          <p className="text-[11px] text-text-secondary">{formatarDataHoraRelativa(dataHora)}</p>
          {conta && <p className="font-mono text-[10.5px] text-text-secondary">{conta}</p>}
        </div>
      </div>
      {origem === "AUDIO" && duracaoAudioSegundos !== null && (
        <p className="flex items-center gap-2 border-t border-line pt-3.5 text-[11px] text-text-secondary">
          <Mic className="size-[11px]" aria-hidden />
          Registrada por voz em {formatarDuracao(duracaoAudioSegundos)}
        </p>
      )}
    </Card>
  );
}

/**
 * Despesa salva (celular). Lê `?transacao=<id>` e busca o lançamento, então
 * recarregar a página não perde nada. Na web o aviso é um toast na tela de
 * registrar, então esta rota só redireciona.
 */
export function RegistrarSucesso() {
  const ehWeb = useEhWeb();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const id = lerIdDaUrl(params.get("transacao"));
  const transacao = useTransacaoQuery(ehWeb ? undefined : id);

  if (ehWeb) return <Navigate to="/app/registrar" replace />;

  const salva = transacao.data;
  const subtitulo = salva
    ? `Salva em ${salva.categoria.nome}${salva.formaPagamento ? ` · ${formaPagamentoRotulo[salva.formaPagamento].toLowerCase()}` : ""}`
    : "";

  return (
    <div className="flex min-h-dvh flex-col bg-paper pt-safe">
      <div className="flex flex-1 flex-col items-center justify-center gap-[26px] px-6">
        {/* Com a despesa carregada, o título visível é o <h1>; nos outros estados, a tela mantém o mesmo. */}
        {!salva && <h1 className="sr-only">Despesa registrada</h1>}
        {id === undefined ? (
          <Aviso titulo="Link inválido" texto="Não encontramos essa despesa." acao="Ver despesas" aoClicar={() => navigate("/app/despesas")} />
        ) : transacao.isPending ? (
          <div className="flex w-full max-w-[342px] flex-col items-center gap-4" aria-busy>
            <Esqueleto className="size-[76px] rounded-full" />
            <Esqueleto className="h-14 w-48" />
            <Esqueleto className="h-[168px] w-full rounded-card" />
            <span className="sr-only">Carregando a despesa…</span>
          </div>
        ) : transacao.isError || !salva ? (
          <ErroAoCarregar titulo="Não foi possível carregar a despesa" erro={transacao.error} aoTentarDeNovo={() => void transacao.refetch()} />
        ) : (
          <>
            <span className="grid size-[76px] place-items-center rounded-full bg-accent text-paper shadow-mint-glow" aria-hidden>
              <Check className="size-8" />
            </span>
            <div role="status" className="flex flex-col items-center gap-[7px] text-center">
              <h1 className="font-display text-2xl font-semibold tracking-[-0.5px]">Despesa registrada</h1>
              <p className="text-[13px] text-text-secondary">{subtitulo}</p>
            </div>
            <ResumoDaDespesa transacao={salva} />
          </>
        )}
      </div>

      <footer className="flex flex-col items-center gap-1 px-5 pb-[calc(26px+env(safe-area-inset-bottom))]">
        <Button variant="dark" size="lg" fullWidth icon={Mic} iconClassName="text-mint" onClick={() => navigate("/app/registrar")}>
          Falar outra despesa
        </Button>
        <Link to="/app/despesas" className={`rounded-field px-4 py-3 text-[12.5px] text-text-secondary ${foco}`}>
          Ver todas as despesas
        </Link>
      </footer>
    </div>
  );
}
