import { useSearchParams } from "react-router";
import { chaveMes, ehChaveMes } from "../utils/formatters";

/**
 * Mês escolhido no seletor, guardado na URL (`?mes=2025-03`) para sobreviver
 * ao recarregar e ir junto quando se navega entre Início e Despesas.
 * Sem o parâmetro (ou com um valor inválido), é o mês atual.
 */
export function useMesSelecionado() {
  const [params, setParams] = useSearchParams();
  const atual = chaveMes(new Date());
  const valor = params.get("mes");
  const mes = ehChaveMes(valor) ? valor : atual;

  function definirMes(novo: string) {
    setParams(
      (anteriores) => {
        const proximos = new URLSearchParams(anteriores);
        if (novo === atual) proximos.delete("mes");
        else proximos.set("mes", novo);
        return proximos;
      },
      { replace: true },
    );
  }

  return { mes, definirMes, ehMesAtual: mes === atual };
}
