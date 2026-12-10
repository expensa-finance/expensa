import { useEffect } from "react";
import { useMatches } from "react-router";

const NOME_DO_APP = "Expensa";

/** Dado que a rota pode guardar em `handle` para dar nome à aba e ao leitor de tela. */
export type HandleComTitulo = { titulo?: string };

/**
 * Atualiza o título da aba ("Despesas · Expensa"). Sem argumento, usa o
 * `handle.titulo` da rota mais interna que tiver um; sem nenhum, fica "Expensa".
 * Quem troca de tela é anunciado pelo leitor de tela por causa do título.
 */
export function useTituloDaPagina(titulo?: string) {
  const matches = useMatches();
  const daRota = [...matches].reverse().find((m) => (m.handle as HandleComTitulo | undefined)?.titulo);
  const nome = titulo ?? (daRota?.handle as HandleComTitulo | undefined)?.titulo;

  useEffect(() => {
    document.title = nome ? `${nome} · ${NOME_DO_APP}` : NOME_DO_APP;
  }, [nome]);
}
