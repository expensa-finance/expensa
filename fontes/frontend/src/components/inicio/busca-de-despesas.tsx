import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { Search } from "lucide-react";
import { Input } from "../ui/input";

/** Busca da barra do topo: leva para Despesas já filtrada. */
export function BuscaDeDespesas({ mes, ehMesAtual }: { mes: string; ehMesAtual: boolean }) {
  const navigate = useNavigate();
  const [busca, setBusca] = useState("");

  function buscar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const params = new URLSearchParams();
    if (busca.trim()) params.set("busca", busca.trim());
    if (!ehMesAtual) params.set("mes", mes);
    const query = params.toString();
    navigate(`/app/despesas${query ? `?${query}` : ""}`);
  }

  return (
    <form role="search" onSubmit={buscar} className="w-60">
      <Input
        type="search"
        size="sm"
        icon={Search}
        label="Buscar despesa"
        hideLabel
        placeholder="Buscar despesa..."
        value={busca}
        onChange={(evento) => setBusca(evento.target.value)}
        enterKeyHint="search"
      />
    </form>
  );
}
