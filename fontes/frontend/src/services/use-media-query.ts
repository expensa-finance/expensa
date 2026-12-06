import { useCallback, useSyncExternalStore } from "react";

/** `true` enquanto a media query casar. Para trocar props de componente por breakpoint (ex.: `tone` do `Input`). */
export function useMediaQuery(query: string): boolean {
  // `subscribe` estável por query: sem isso, o React reassina o `matchMedia` a cada render.
  const subscribe = useCallback(
    (aoMudar: () => void) => {
      const lista = window.matchMedia(query);
      lista.addEventListener("change", aoMudar);
      return () => lista.removeEventListener("change", aoMudar);
    },
    [query],
  );
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false);
}
