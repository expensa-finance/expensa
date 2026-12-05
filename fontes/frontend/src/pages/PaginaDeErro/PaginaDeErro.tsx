import { Link, isRouteErrorResponse, useRouteError } from "react-router";
import { Logo } from "../../components/layout/Logo";

/**
 * Rota inexistente (`*`) e erro inesperado ao renderizar uma tela
 * (`errorElement` da raiz).
 */
export function PaginaDeErro() {
  const erro = useRouteError();
  const naoEncontrada = !erro || (isRouteErrorResponse(erro) && erro.status === 404);

  return (
    <main className="grid min-h-dvh place-items-center bg-paper px-6 pt-safe pb-safe">
      <div className="flex max-w-sm flex-col items-center gap-4 text-center">
        <Logo size="lg" somenteMarca />
        <h1 className="font-display text-2xl font-semibold tracking-[-0.6px]">
          {naoEncontrada ? "Página não encontrada" : "Algo deu errado"}
        </h1>
        <p className="text-[13.5px] text-text-secondary">
          {naoEncontrada
            ? "O endereço que você abriu não existe no Expensa."
            : "Tivemos um problema ao abrir esta tela. Tente de novo em instantes."}
        </p>
        <Link
          to="/app"
          className="inline-flex h-12 items-center rounded-control bg-accent px-5 font-display text-sm font-semibold text-paper transition-colors hover:bg-accent/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint-mid"
        >
          Voltar para o início
        </Link>
      </div>
    </main>
  );
}
