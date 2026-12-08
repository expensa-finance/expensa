import { Esqueleto } from "../feedback/esqueleto";

/** Lugar do cartão global e dos cartões de categoria enquanto os dados chegam. */
export function OrcamentoCarregando() {
  return (
    <div role="status" className="flex flex-col gap-[22px]">
      <span className="sr-only">Carregando orçamento…</span>
      <Esqueleto className="h-[164px] rounded-card" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <Esqueleto key={i} className="h-44 rounded-card xl:h-[300px]" />
        ))}
      </div>
    </div>
  );
}
