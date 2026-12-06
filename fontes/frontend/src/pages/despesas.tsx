import { DespesasCelular } from "../components/despesas/despesas-celular";
import { DespesasWeb } from "../components/despesas/despesas-web";
import { useDadosDeDespesas } from "../services/use-dados-despesas";
import { useEhWeb } from "../services/use-eh-web";

/** Despesas: lista agrupada por dia no celular e tabela na web (a partir de `lg`). */
export function Despesas() {
  const dados = useDadosDeDespesas();
  const ehWeb = useEhWeb();
  return ehWeb ? <DespesasWeb dados={dados} /> : <DespesasCelular dados={dados} />;
}
