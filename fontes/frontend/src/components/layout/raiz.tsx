import { Outlet } from "react-router";
import { useTituloDaPagina } from "../../services/use-titulo-da-pagina";

/** Raiz do mapa de rotas: mantém o título da aba em dia e entrega a rota filha. */
export function Raiz() {
  useTituloDaPagina();
  return <Outlet />;
}
