import { WifiOff } from "lucide-react";
import { Logo } from "./logo";

/**
 * O app abriu sem internet (o PWA vem do cache) e ainda não sabe quem está
 * logado. Não há botão: a verificação da sessão fica pausada e recomeça
 * sozinha quando a conexão volta, e a tela troca.
 */
export function TelaSemConexao() {
  return (
    <main className="grid min-h-dvh place-items-center bg-paper px-6 pt-safe pb-safe">
      <div role="alert" className="flex max-w-sm flex-col items-center gap-4 text-center">
        <Logo size="lg" somenteMarca />
        <h1 className="flex items-center gap-2 font-display text-xl font-semibold tracking-[-0.4px]">
          <WifiOff className="size-5 text-text-secondary" aria-hidden />
          Sem conexão
        </h1>
        <p className="text-[13.5px] text-text-secondary">
          O Expensa precisa da internet para abrir sua conta. Esta tela continua sozinha assim que a conexão voltar.
        </p>
      </div>
    </main>
  );
}
