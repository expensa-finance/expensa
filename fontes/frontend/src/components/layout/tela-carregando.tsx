import { Logo } from "./logo";

/** Tela cheia enquanto a sessão é verificada. */
export function TelaCarregando() {
  return (
    <main className="grid min-h-dvh place-items-center bg-paper">
      <Logo size="lg" somenteMarca className="animate-pulse motion-reduce:animate-none" />
      <span role="status" className="sr-only">
        Carregando…
      </span>
    </main>
  );
}
