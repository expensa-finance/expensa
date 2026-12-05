import { Logo } from "./logo";

/** Tela cheia enquanto a sessão é verificada. */
export function TelaCarregando() {
  return (
    <div role="status" className="grid min-h-dvh place-items-center bg-paper">
      <Logo size="lg" somenteMarca className="animate-pulse motion-reduce:animate-none" />
      <span className="sr-only">Carregando…</span>
    </div>
  );
}
