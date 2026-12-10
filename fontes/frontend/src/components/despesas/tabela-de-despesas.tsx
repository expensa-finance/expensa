import { Mic } from "lucide-react";
import { Badge } from "../ui/badge";
import { Card } from "../ui/card";
import { Money } from "../ui/money";
import { ListaCarregando } from "../feedback/lista-carregando";
import { IconeCategoria } from "./icone-categoria";
import { SemResultados } from "./sem-resultados";
import type { DadosDeDespesas } from "../../services/use-dados-despesas";
import { formatarDataHoraRelativa } from "../../utils/formatters";
import { descreverOrigem, rotuloPagamento } from "../../utils/resumo-despesas";

/** Larguras das colunas, na proporção do design (1120 px de tabela). */
const colunas = [
  { titulo: "Estabelecimento", largura: "w-[34%]" },
  { titulo: "Categoria", largura: "w-[14%]" },
  { titulo: "Pagamento", largura: "w-[18%]" },
  { titulo: "Origem", largura: "w-[11%]" },
  { titulo: "Data", largura: "w-[12%]" },
  { titulo: "Valor", largura: "w-[11%]" },
];

// Espaço entre colunas e margem nas pontas, como no design (gap 16, padding 24).
const celula = "px-2 first:pl-6 last:pr-6";

export function TabelaDeDespesas({ dados }: { dados: DadosDeDespesas }) {
  const { filtradas, carregando } = dados;

  return (
    <Card padding="none" className="overflow-hidden rounded-[20px]">
      <table className="w-full table-fixed text-left">
        <colgroup>
          {colunas.map(({ titulo, largura }) => (
            <col key={titulo} className={largura} />
          ))}
        </colgroup>
        <thead className="border-b border-line bg-tint">
          <tr>
            {colunas.map(({ titulo }) => (
              <th
                key={titulo}
                scope="col"
                className={`${celula} py-3.5 text-[10.5px] font-semibold tracking-[1px] text-text-secondary uppercase ${titulo === "Valor" ? "text-right" : ""}`}
              >
                {titulo}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {carregando ? (
            <tr>
              <td colSpan={colunas.length} className="p-6">
                <ListaCarregando rotulo="Carregando despesas…" />
              </td>
            </tr>
          ) : filtradas.length === 0 ? (
            <tr>
              <td colSpan={colunas.length}>
                <SemResultados dados={dados} />
              </td>
            </tr>
          ) : (
            filtradas.map((t) => (
              <tr key={t.id} className="border-b border-line last:border-b-0">
                <td className={`${celula} py-[13px]`}>
                  <span className="flex min-w-0 items-center gap-3">
                    <IconeCategoria categoria={t.categoria.nome} size="xs" />
                    <span className="truncate text-[13.5px] font-medium">{t.descricao}</span>
                  </span>
                </td>
                <td className={celula}>
                  <Badge>{t.categoria.nome}</Badge>
                </td>
                <td className={`${celula} truncate text-[12.5px] text-text-secondary`}>
                  {[rotuloPagamento(t), t.conta].filter(Boolean).join(" · ") || "—"}
                </td>
                <td className={celula}>
                  <span
                    className={`inline-flex items-center gap-[5px] font-mono text-[11px] whitespace-nowrap ${t.origem === "AUDIO" ? "text-accent" : "text-text-secondary"}`}
                  >
                    {t.origem === "AUDIO" && <Mic className="size-3" aria-hidden />}
                    {descreverOrigem(t)}
                  </span>
                </td>
                <td className={`${celula} text-xs whitespace-nowrap text-text-secondary`}>
                  {formatarDataHoraRelativa(t.dataHora)}
                </td>
                <td className={`${celula} text-right`}>
                  <Money value={t.valor} size="sm" />
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </Card>
  );
}
