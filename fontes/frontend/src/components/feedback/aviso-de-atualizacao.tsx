import { useEffect } from "react";
import { toast } from "sonner";
import { useRegisterSW } from "virtual:pwa-register/react";

/** De quanto em quanto tempo o app pergunta ao servidor se saiu versão nova. */
const INTERVALO_DE_VERIFICACAO_MS = 60 * 60 * 1000;

/**
 * Registra o service worker do PWA (só no build de produção) e, quando sai
 * uma versão nova, mostra um toast com "Atualizar". A página não recarrega
 * sozinha: isso cortaria uma gravação ou um formulário pela metade.
 */
export function AvisoDeAtualizacao() {
  const {
    needRefresh: [temVersaoNova],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registro) {
      if (registro) setInterval(() => void registro.update(), INTERVALO_DE_VERIFICACAO_MS);
    },
  });

  useEffect(() => {
    if (!temVersaoNova) return;
    toast("Nova versão disponível", {
      id: "nova-versao",
      duration: Infinity,
      action: { label: "Atualizar", onClick: () => void updateServiceWorker(true) },
    });
  }, [temVersaoNova, updateServiceWorker]);

  return null;
}
