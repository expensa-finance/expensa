import { useEffect, useId, useRef } from "react";
import { Copy } from "lucide-react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { useFormularioDeMetas } from "../../services/use-formulario-de-metas";
import type { Categoria } from "../../schemas/categoria";
import type { Orcamento } from "../../schemas/orcamento";
import { formatarMesAno, formatarNomeDoMes, somarMeses } from "../../utils/formatters";

type Props = {
  /** Metas atuais do mês que está sendo ajustado. */
  metas: Orcamento;
  categorias: Pick<Categoria, "id" | "nome">[];
  aoFechar: () => void;
};

/**
 * Diálogo "Ajustar metas" (não há tela no design). Usa `<dialog>` nativo, que
 * prende o foco, fecha com Esc e devolve o foco a quem abriu. No celular sobe
 * de baixo e ocupa a largura toda. Monte só quando for abrir.
 */
export function FormularioDeMetas({ metas, categorias, aoFechar }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const idTitulo = useId();
  // Fechar sempre pelo `close()`: é ele que devolve o foco; o `onClose` avisa a tela.
  const fechar = () => dialogo.current?.close();
  const form = useFormularioDeMetas(metas, categorias.map((c) => c.id), fechar);

  useEffect(() => {
    if (!dialogo.current?.open) dialogo.current?.showModal();
  }, []);

  // Leva até o primeiro campo com erro, que pode estar fora da rolagem no celular.
  useEffect(() => {
    dialogo.current?.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus();
  }, [form.recusas]);

  return (
    <dialog
      ref={dialogo}
      aria-labelledby={idTitulo}
      onClose={aoFechar}
      onCancel={(evento) => {
        if (form.salvando) evento.preventDefault();
      }}
      className="mx-0 mt-auto mb-0 w-full max-w-none rounded-t-panel bg-card text-text-primary backdrop:bg-ink/50 sm:m-auto sm:max-w-md sm:rounded-panel"
    >
      <form
        noValidate
        onSubmit={(evento) => {
          evento.preventDefault();
          form.enviar();
        }}
        className="flex max-h-[88dvh] flex-col"
      >
        <header className="flex flex-col gap-[3px] px-6 pt-6 pb-4">
          <h2 id={idTitulo} className="font-display text-xl font-semibold tracking-[-0.4px]">
            Ajustar metas
          </h2>
          <p className="text-[12.5px] text-text-secondary">{formatarMesAno(metas.mes)} · campo vazio fica sem limite</p>
        </header>

        <div className="flex min-h-0 flex-col gap-4 overflow-y-auto px-6 pt-1 pb-2">
          {form.copiarDoMesAnterior && (
            <Button variant="secondary" size="sm" icon={Copy} onClick={form.copiarDoMesAnterior}>
              Copiar de {formatarNomeDoMes(somarMeses(metas.mes, -1))}
            </Button>
          )}
          <Input
            label="Meta global do mês (R$)"
            inputMode="decimal"
            autoComplete="off"
            placeholder="Sem limite"
            value={form.campos.global ?? ""}
            onChange={(evento) => form.mudar("global", evento.target.value)}
            error={form.erros.global}
          />
          <fieldset className="flex flex-col gap-3">
            <legend className="mb-3 font-display text-[15px] font-semibold">Limites por categoria (R$)</legend>
            {categorias.map(({ id, nome }) => (
              <Input
                key={id}
                label={nome}
                inputMode="decimal"
                autoComplete="off"
                placeholder="Sem limite"
                value={form.campos[`${id}`] ?? ""}
                onChange={(evento) => form.mudar(`${id}`, evento.target.value)}
                error={form.erros[`${id}`]}
              />
            ))}
          </fieldset>
        </div>

        <footer className="flex flex-col gap-3 border-t border-line px-6 pt-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
          {form.falha && (
            <p role="alert" className="text-xs font-medium text-danger">
              {form.falha}
            </p>
          )}
          {!form.online && (
            <p role="status" className="text-xs text-text-secondary">
              Sem conexão. Volte a ficar online para salvar as metas.
            </p>
          )}
          <div className="flex justify-end gap-2.5">
            <Button variant="secondary" size="sm" onClick={fechar} disabled={form.salvando}>
              Cancelar
            </Button>
            <Button type="submit" size="sm" disabled={form.salvando || !form.online}>
              {form.salvando ? "Salvando…" : "Salvar metas"}
            </Button>
          </div>
        </footer>
      </form>
    </dialog>
  );
}
