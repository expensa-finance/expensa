import { Chip } from "../ui/chip";
import type { DadosDeDespesas } from "../../services/use-dados-despesas";

export function ChipsDeCategoria({ dados, comContagem, className = "" }: { dados: DadosDeDespesas; comContagem: boolean; className?: string }) {
  const { categorias, filtros, resumo } = dados;
  const rotulo = (nome: string, quantidade: number) => (comContagem ? `${nome} (${quantidade})` : nome);
  return (
    <div role="group" aria-label="Filtrar por categoria" className={`flex gap-2 ${className}`}>
      <Chip selected={filtros.categoriaId === undefined} onClick={() => filtros.definirCategoria(undefined)}>
        {rotulo("Todos", resumo.quantidade)}
      </Chip>
      {categorias.map((c) => (
        <Chip key={c.id} selected={filtros.categoriaId === c.id} onClick={() => filtros.definirCategoria(c.id)}>
          {rotulo(c.nome, c.quantidade)}
        </Chip>
      ))}
    </div>
  );
}
