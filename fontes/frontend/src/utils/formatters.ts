// TEMPORÁRIO (A2): a tarefa B2 cria os formatadores oficiais (BRL e datas pt-BR).
// Quando a B2 entrar na main, troque este arquivo pelo dela e ajuste os imports.

type OpcoesBRL = {
  /** Mostra os centavos. Padrão: sim. Sem centavos, o valor é arredondado (ex.: "R$ 3.000"). */
  centavos?: boolean;
};

export function formatarBRL(valor: number, { centavos = true }: OpcoesBRL = {}): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: centavos ? 2 : 0,
    maximumFractionDigits: centavos ? 2 : 0,
  }).format(valor);
}
