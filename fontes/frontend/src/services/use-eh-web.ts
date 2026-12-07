import { useMediaQuery } from "./use-media-query";

/** `true` a partir do breakpoint `lg` (1024 px), onde o layout web substitui o do celular. */
export function useEhWeb(): boolean {
  return useMediaQuery("(min-width: 1024px)");
}
