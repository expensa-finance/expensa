import { useId } from "react";
import { SlidersHorizontal } from "lucide-react";
import { formaPagamentoRotulo, formaPagamentoSchema, type FormaPagamento } from "../../schemas/transacao";

/** "Pagamento: Todos": `<select>` nativo com cara de pílula. */
export function FiltroDePagamento({
  valor,
  aoMudar,
}: {
  valor: FormaPagamento | undefined;
  aoMudar: (forma: FormaPagamento | undefined) => void;
}) {
  const id = useId();
  return (
    <div
      className={`relative flex h-[31px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[12.5px] font-medium transition-colors focus-within:border-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus ${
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
        {formaPagamentoSchema.options.map((forma) => (
          <option key={forma} value={forma}>
            {formaPagamentoRotulo[forma]}
          </option>
        ))}
      </select>
    </div>
  );
}
