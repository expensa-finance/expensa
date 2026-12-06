import { InicioCelular } from "../components/inicio/inicio-celular";
import { InicioWeb } from "../components/inicio/inicio-web";
import { useDadosDoInicio } from "../services/use-dados-inicio";
import { useEhWeb } from "../services/use-eh-web";

/** Início (celular) e Visão geral (web, a partir de `lg`). */
export function Inicio() {
  const dados = useDadosDoInicio();
  const ehWeb = useEhWeb();
  return ehWeb ? <InicioWeb dados={dados} /> : <InicioCelular dados={dados} />;
}
