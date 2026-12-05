import { useSyncExternalStore } from "react";

/** `true` enquanto a media query casar. Para trocar props de componente por breakpoint (ex.: `tone` do `Input`). */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (aoMudar) => {
      const lista = window.matchMedia(query);
      lista.addEventListener("change", aoMudar);
      return () => lista.removeEventListener("change", aoMudar);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}
