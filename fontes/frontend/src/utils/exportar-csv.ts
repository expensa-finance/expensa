import { formaPagamentoRotulo, type Transacao } from "../schemas/transacao";
import { formatarData, formatarDecimal, formatarHora } from "./formatters";
import { descreverOrigem } from "./resumo-despesas";

/**
 * CSV das despesas no formato que o Excel em português abre direto: separador
 * `;`, vírgula decimal e BOM no começo (senão os acentos saem quebrados).
 */
export function gerarCsvDespesas(transacoes: Transacao[]): string {
  const cabecalho = ["Data", "Hora", "Estabelecimento", "Categoria", "Pagamento", "Conta", "Origem", "Valor"];
  const linhas = transacoes.map((t) => [
    formatarData(t.dataHora),
    formatarHora(t.dataHora),
    t.descricao,
    t.categoria.nome,
    t.formaPagamento ? formaPagamentoRotulo[t.formaPagamento] : "",
    t.conta ?? "",
    descreverOrigem(t),
    formatarDecimal(t.valor),
  ]);
  return "﻿" + [cabecalho, ...linhas].map((linha) => linha.map(celula).join(";")).join("\r\n");
}

/** Aspas em volta quando o texto tem `;`, aspas ou quebra de linha; e neutraliza fórmulas (`=`, `+`, `-`, `@`). */
function celula(valor: string): string {
  // Um estabelecimento como "=HYPERLINK(...)" viraria fórmula no Excel.
  const seguro = /^[=+\-@]/.test(valor) && !/^-?\d+(,\d+)?$/.test(valor) ? `'${valor}` : valor;
  return /[;"\r\n]/.test(seguro) ? `"${seguro.replace(/"/g, '""')}"` : seguro;
}

/** Faz o navegador baixar `conteudo` como um arquivo. */
export function baixarArquivo(nome: string, conteudo: string, tipo = "text/csv;charset=utf-8") {
  const url = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
  const link = document.createElement("a");
  link.href = url;
  link.download = nome;
  link.click();
  // Revogar na hora pode cancelar o download em alguns navegadores.
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

/** Baixa as despesas como `despesas-2025-03.csv` (Despesas e Relatórios). */
export function baixarCsvDoMes(transacoes: Transacao[], mes: string) {
  baixarArquivo(`despesas-${mes}.csv`, gerarCsvDespesas(transacoes));
}
