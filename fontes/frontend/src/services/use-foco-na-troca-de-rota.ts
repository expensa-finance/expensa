import { useEffect, useRef } from "react";
import { useLocation } from "react-router";

/**
 * Numa troca de tela o navegador não faz nada: o foco fica no link clicado (ou se
 * perde, se ele sumiu) e o leitor de tela não percebe que a página mudou. Depois
 * de cada mudança de caminho, leva o foco ao `<h1>` da tela (ou ao `<main>`, se
 * ainda não houver) e rola para o topo. Não age na primeira carga, nem quando só a
 * busca da URL muda (`?mes=`, filtros).
 */
export function useFocoNaTrocaDeRota() {
  const { pathname } = useLocation();
  const anterior = useRef(pathname);

  useEffect(() => {
    if (anterior.current === pathname) return;
    anterior.current = pathname;

    const alvo = document.querySelector<HTMLElement>("main h1") ?? document.querySelector<HTMLElement>("main");
    if (!alvo) return;
    // Só recebe foco por código: fora da ordem do Tab, sem anel (não é um controle).
    alvo.tabIndex = -1;
    alvo.style.outline = "none";
    alvo.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [pathname]);
}
