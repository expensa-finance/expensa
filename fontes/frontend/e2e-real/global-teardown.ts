import { varrerResiduos } from "./banco";

// Rede de segurança no fim: garante que nenhuma conta de teste fique no banco.
export default function globalTeardown() {
  const sobraram = varrerResiduos();
  if (sobraram > 0) console.log(`[e2e-real] ${sobraram} conta(s) de teste sobraram e foram apagadas.`);
}
