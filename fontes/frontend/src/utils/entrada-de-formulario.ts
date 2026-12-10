import { idSchema } from "../schemas/comum";
import { parseData } from "./formatters";

/**
 * Lê um valor digitado em reais: "42,90", "42.90", "R$ 1.234,56", "150".
 * Devolve `undefined` se não for um valor válido (até duas casas decimais).
 */
export function lerValor(texto: string): number | undefined {
  const limpo = texto.replace(/[R$\s]/g, "");
  if (!limpo) return undefined;

  let normal = limpo;
  if (limpo.includes(",")) normal = limpo.replace(/\./g, "").replace(",", ".");
  // "1.234" sem vírgula é milhar, não 1,234.
  else if (/^\d{1,3}(\.\d{3})+$/.test(limpo)) normal = limpo.replace(/\./g, "");

  return /^\d+(\.\d{1,2})?$/.test(normal) ? Number(normal) : undefined;
}

/** Dígitos aceitos no valor: 10 antes da vírgula e 2 depois, o máximo da API. */
const DIGITOS_DO_VALOR = 12;

/**
 * Máscara de dinheiro enquanto a pessoa digita, como nos apps de banco: os
 * dígitos entram pela direita, os dois últimos são os centavos e os pontos de
 * milhar aparecem sozinhos. "4290" → "42,90"; "100000000" → "1.000.000,00".
 * Aceita texto já formatado ("R$ 1.842,60") e ignora dígitos além do máximo.
 */
export function mascararValor(texto: string): string {
  const digitos = texto.replace(/\D/g, "").replace(/^0+/, "").slice(0, DIGITOS_DO_VALOR);
  if (!digitos) return "";
  const completo = digitos.padStart(3, "0");
  const inteiro = completo.slice(0, -2).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${inteiro},${completo.slice(-2)}`;
}

/** ISO da API → texto de `<input type="datetime-local">` no fuso do aparelho (`2025-03-13T09:41`). */
export function dataHoraParaCampo(iso: string): string {
  const data = parseData(iso);
  const dois = (n: number) => String(n).padStart(2, "0");
  return `${data.getFullYear()}-${dois(data.getMonth() + 1)}-${dois(data.getDate())}T${dois(data.getHours())}:${dois(data.getMinutes())}`;
}

/** Texto de `<input type="datetime-local">` → ISO 8601 com fuso, ou `undefined` se estiver vazio ou inválido. */
export function campoParaDataHora(campo: string): string | undefined {
  if (!campo) return undefined;
  const data = new Date(campo);
  return Number.isNaN(data.getTime()) ? undefined : data.toISOString();
}

/**
 * Lê um id que veio da URL (`?mensagem=12`). A URL é entrada do usuário: só
 * aceita inteiros positivos, para nada além disso entrar no caminho da API.
 */
export function lerIdDaUrl(texto: string | null): number | undefined {
  if (!texto || !/^\d{1,15}$/.test(texto)) return undefined;
  const id = idSchema.safeParse(Number(texto));
  return id.success ? id.data : undefined;
}
