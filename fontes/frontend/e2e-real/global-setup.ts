import { varrerResiduos } from "./banco";

// Antes de tudo: apaga o que uma execução interrompida deixou para trás.
export default function globalSetup() {
  const apagados = varrerResiduos();
  if (apagados > 0) console.log(`[e2e-real] ${apagados} conta(s) de teste antigas apagadas.`);
}
