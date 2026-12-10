import { Link, isRouteErrorResponse, useRouteError } from "react-router";
import { useTituloDaPagina } from "../services/use-titulo-da-pagina";
import { foco } from "../utils/estilos";
import { Logo } from "../components/layout/logo";

/**
 * Rota inexistente (`*`) e erro inesperado ao renderizar uma tela
 * (`errorElement` da raiz).
 */
export function PaginaDeErro() {
  const erro = useRouteError();
  const naoEncontrada = !erro || (isRouteErrorResponse(erro) && erro.status === 404);

  useTituloDaPagina(naoEncontrada ? "Página não encontrada" : "Algo deu errado");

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
          className={`inline-flex h-12 items-center rounded-control bg-accent px-5 font-display text-sm font-semibold text-paper transition-colors hover:bg-accent/90 ${foco}`}
        >
          Voltar para o início
        </Link>
      </div>
    </main>
  );
}
