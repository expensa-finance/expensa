import { Calendar, Check, CreditCard, Mic, Pencil, Play, Square, Store } from "lucide-react";
import { Button } from "../ui/button";
import { Chip } from "../ui/chip";
import { Money } from "../ui/money";
import { Esqueleto } from "../feedback/esqueleto";
import type { Rascunho } from "../../schemas/mensagem";
import { formaPagamentoRotulo, type FormaPagamento, type Transacao } from "../../schemas/transacao";
import { useCategoriasQuery } from "../../services/use-categorias-query";
import { useReproduzirAudio } from "../../services/use-reproduzir-audio";
import { useRevisaoDoRascunho } from "../../services/use-revisao-do-rascunho";
import { foco } from "../../utils/estilos";
import { formatarDuracao } from "../../utils/formatters";
import { LinhaDeCampo } from "./linha-de-campo";

const FORMAS = Object.keys(formaPagamentoRotulo) as FormaPagamento[];

type Props = {
  rascunho: Rascunho;
  /** `celular`: tela própria, com a transcrição e "Descartar gravação". `web`: dentro do cartão ao lado do gravador. */
  variante: "celular" | "web";
  aoSalvar: (transacao: Transacao) => void;
  /** Só no celular: link "Descartar gravação". */
  aoDescartar?: () => void;
  descartando?: boolean;
  /** Só na web: o áudio gravado, para "Ouvir novamente". */
  audio?: Blob | null;
};

const rotuloDeSecao = "text-[10px] font-semibold tracking-[1.2px] text-text-secondary";

/**
 * Formulário "Confirmar despesa": mostra o que a IA entendeu e deixa corrigir
 * cada campo antes de salvar. Usado na tela do celular e no cartão da web.
 */
export function FormularioDeRevisao({ rascunho, variante, aoSalvar, aoDescartar, descartando = false, audio = null }: Props) {
  const r = useRevisaoDoRascunho(rascunho, aoSalvar);
  const categorias = useCategoriasQuery();
  const player = useReproduzirAudio(audio);
  const web = variante === "web";

  return (
    <form
      noValidate
      onSubmit={(evento) => {
        evento.preventDefault();
        r.salvar();
      }}
      className={`flex flex-col ${web ? "flex-1 justify-between gap-5" : "gap-6"}`}
    >
      <div className={`flex flex-col ${web ? "gap-5" : "gap-6"}`}>
        {!web && rascunho.transcricao && (
          <div className="flex flex-col gap-[9px] rounded-cta bg-dark px-4 py-[15px]">
            <p className="flex items-center gap-1.5 text-[10.5px] font-medium tracking-[0.4px] text-on-dark-soft">
              <Mic className="size-[11px] text-mint" aria-hidden />
              Transcrito
              {rascunho.duracaoAudioSegundos !== null && ` · ${formatarDuracao(rascunho.duracaoAudioSegundos)}`}
            </p>
            <p className="text-[12.5px] leading-[19px] text-on-dark-strong">“{rascunho.transcricao}”</p>
          </div>
        )}

        <div className={web ? "flex flex-col gap-1.5 rounded-card bg-tint px-5 py-[18px]" : "flex flex-col gap-1.5"}>
          <p className={web ? "text-[10.5px] font-semibold tracking-[1.2px] text-text-secondary" : rotuloDeSecao}>
            {web ? "VALOR DETECTADO" : "VALOR LIDO"}
          </p>
          <div className="flex items-center justify-between gap-2.5">
            {r.editandoValor ? (
              <div className="flex min-w-0 flex-1 items-baseline gap-2 rounded-field font-mono text-[40px] font-medium tracking-[-1.6px] text-text-primary focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus">
                <span aria-hidden>R$</span>
                <input
                  autoFocus
                  inputMode="decimal"
                  aria-label="Valor da despesa"
                  aria-invalid={r.erros.valor ? true : undefined}
                  placeholder="0,00"
                  value={r.valorTexto}
                  onChange={(evento) => r.mudarValor(evento.target.value)}
                  className="w-full min-w-0 bg-transparent outline-none placeholder:text-text-secondary"
                />
              </div>
            ) : (
              <>
                <Money value={r.valor ?? 0} size="display" />
                <button
                  type="button"
                  aria-label="Editar valor"
                  onClick={r.editarValor}
                  className={`relative grid size-8 shrink-0 place-items-center rounded-full after:absolute after:-inset-1.5 after:content-[''] ${web ? "bg-card" : "bg-tint"} text-text-secondary ${foco}`}
                >
                  <Pencil className="size-[13px]" aria-hidden />
                </button>
              </>
            )}
          </div>
          {r.erros.valor && (
            <p role="alert" className="text-xs font-medium text-danger">
              {r.erros.valor}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-2.5">
          <p id="categoria-da-despesa" className={web ? "text-[10.5px] font-semibold tracking-[1.2px] text-text-secondary" : rotuloDeSecao}>
            CATEGORIA
          </p>
          <div role="group" aria-labelledby="categoria-da-despesa" className="flex flex-wrap gap-2">
            {categorias.isPending && Array.from({ length: 5 }, (_, i) => <Esqueleto key={i} className="h-[33px] w-20 rounded-full" />)}
            {categorias.isError && (
              <Button variant="soft" size="sm" onClick={() => void categorias.refetch()}>
                Não foi possível carregar as categorias. Tentar de novo
              </Button>
            )}
            {categorias.data?.map((categoria) => (
              <Chip
                key={categoria.id}
                variant={web ? "outline" : "solid"}
                selected={categoria.id === r.categoriaId}
                onClick={() => r.escolherCategoria(categoria.id)}
              >
                {categoria.nome}
              </Chip>
            ))}
          </div>
          {r.erros.categoriaId && (
            <p role="alert" className="text-xs font-medium text-danger">
              {r.erros.categoriaId}
            </p>
          )}
        </div>

        <div>
          <LinhaDeCampo icone={Store} rotulo={web ? "Estabelecimento" : "Local"} erro={r.erros.descricao}>
            {(id) => (
              <input
                id={id}
                value={r.descricao}
                placeholder="Onde foi?"
                maxLength={140}
                aria-invalid={r.erros.descricao ? true : undefined}
                onChange={(evento) => r.mudarDescricao(evento.target.value)}
                className="min-w-0 bg-transparent text-right outline-none placeholder:font-normal placeholder:text-text-secondary"
              />
            )}
          </LinhaDeCampo>
          <LinhaDeCampo icone={CreditCard} rotulo="Pagamento" erro={r.erros.formaPagamento}>
            {(id) => (
              <>
                <select
                  id={id}
                  value={r.formaPagamento ?? ""}
                  onChange={(evento) => r.escolherFormaPagamento(evento.target.value)}
                  className="min-w-0 appearance-none bg-transparent text-right outline-none"
                >
                  <option value="">Não informado</option>
                  {FORMAS.map((forma) => (
                    <option key={forma} value={forma}>
                      {formaPagamentoRotulo[forma]}
                    </option>
                  ))}
                </select>
                {rascunho.conta && <span className="shrink-0 font-normal text-text-secondary">· {rascunho.conta}</span>}
              </>
            )}
          </LinhaDeCampo>
          <LinhaDeCampo icone={Calendar} rotulo={web ? "Data e hora" : "Data"} erro={r.erros.dataHora}>
            {(id) => (
              <input
                id={id}
                type="datetime-local"
                value={r.dataHora}
                aria-invalid={r.erros.dataHora ? true : undefined}
                onChange={(evento) => r.mudarDataHora(evento.target.value)}
                className="min-w-0 bg-transparent text-right outline-none"
              />
            )}
          </LinhaDeCampo>
        </div>
      </div>

      {web ? (
        <div className="flex flex-col gap-2.5">
          <Button type="submit" fullWidth icon={Check} disabled={r.salvando}>
            {r.salvando ? "Salvando…" : "Salvar despesa"}
          </Button>
          <Button
            variant="soft"
            size="sm"
            fullWidth
            icon={player.tocando ? Square : Play}
            disabled={!player.disponivel}
            onClick={player.alternar}
          >
            {player.tocando ? "Parar áudio" : "Ouvir novamente"}
          </Button>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-1.5 pt-1.5">
          <Button type="submit" size="lg" fullWidth icon={Check} disabled={r.salvando}>
            {r.salvando ? "Salvando…" : "Salvar despesa"}
          </Button>
          {aoDescartar && (
            <button
              type="button"
              disabled={descartando || r.salvando}
              onClick={aoDescartar}
              className={`rounded-field px-4 py-3 text-xs text-text-secondary disabled:opacity-50 ${foco}`}
            >
              {descartando ? "Descartando…" : "Descartar gravação"}
            </button>
          )}
        </div>
      )}
    </form>
  );
}
