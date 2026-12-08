import { RelatoriosCelular } from "../components/relatorios/relatorios-celular";
import { RelatoriosWeb } from "../components/relatorios/relatorios-web";
import { useDadosDeRelatorios } from "../services/use-dados-relatorios";
import { useEhWeb } from "../services/use-eh-web";

/** Relatórios: total do mês, gastos por dia da semana, por categoria e um insight. */
export function Relatorios() {
  const dados = useDadosDeRelatorios();
  const ehWeb = useEhWeb();
  return ehWeb ? <RelatoriosWeb dados={dados} /> : <RelatoriosCelular dados={dados} />;
}
