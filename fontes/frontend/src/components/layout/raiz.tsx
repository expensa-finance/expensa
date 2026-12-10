import { Outlet } from "react-router";
import { useFocoNaTrocaDeRota } from "../../services/use-foco-na-troca-de-rota";
import { useTituloDaPagina } from "../../services/use-titulo-da-pagina";

/** Raiz do mapa de rotas: mantém o título da aba e o foco da troca de tela em dia e entrega a rota filha. */
export function Raiz() {
  useTituloDaPagina();
  useFocoNaTrocaDeRota();
  return <Outlet />;
}
