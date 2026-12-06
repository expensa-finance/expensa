import { useSearchParams } from "react-router";
import { formaPagamentoSchema, type FormaPagamento } from "../schemas/transacao";

/**
 * Filtros guardados na URL (`?categoria=1&pagamento=PIX&busca=uber`), para
 * sobreviverem ao recarregar e para a busca da Visão geral cair aqui já filtrada.
 */
export function useFiltrosDeDespesas() {
  const [params, setParams] = useSearchParams();
  const categoria = Number(params.get("categoria"));
  const pagamento = formaPagamentoSchema.safeParse(params.get("pagamento"));

  function definir(chave: "categoria" | "pagamento" | "busca", valor: string | null) {
    setParams(
      (anteriores) => {
        const proximos = new URLSearchParams(anteriores);
        if (valor) proximos.set(chave, valor);
        else proximos.delete(chave);
        return proximos;
      },
      { replace: true },
    );
  }

  return {
    categoriaId: Number.isInteger(categoria) && categoria > 0 ? categoria : undefined,
    formaPagamento: pagamento.success ? pagamento.data : undefined,
    busca: params.get("busca") ?? "",
    definirCategoria: (id: number | undefined) => definir("categoria", id ? String(id) : null),
    definirPagamento: (forma: FormaPagamento | undefined) => definir("pagamento", forma ?? null),
    definirBusca: (texto: string) => definir("busca", texto || null),
    limpar: () => {
      setParams(
        (anteriores) => {
          const proximos = new URLSearchParams(anteriores);
          ["categoria", "pagamento", "busca"].forEach((chave) => proximos.delete(chave));
          return proximos;
        },
        { replace: true },
      );
    },
  };
}
