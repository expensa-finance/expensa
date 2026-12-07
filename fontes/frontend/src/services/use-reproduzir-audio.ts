import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Toca o áudio que acabou de ser gravado ("Ouvir novamente"). O áudio fica só
 * na memória da página: depois de recarregar, `disponivel` é `false`.
 */
export function useReproduzirAudio(audio: Blob | null) {
  const [tocando, setTocando] = useState(false);
  const elemento = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!audio) return;
    const url = URL.createObjectURL(audio);
    const player = new Audio(url);
    player.onplay = () => setTocando(true);
    player.onpause = () => setTocando(false);
    player.onended = () => setTocando(false);
    elemento.current = player;
    return () => {
      player.pause();
      player.removeAttribute("src");
      URL.revokeObjectURL(url);
      elemento.current = null;
    };
  }, [audio]);

  const alternar = useCallback(() => {
    const player = elemento.current;
    if (!player) return;
    if (player.paused) {
      player.currentTime = 0;
      player.play().catch(() => setTocando(false));
    } else {
      player.pause();
    }
  }, []);

  return { tocando, alternar, disponivel: audio !== null };
}
