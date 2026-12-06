/**
 * Formatadores pt-BR usados nas telas. Os formatos seguem o design:
 * "R$ 1.842,60", "Quinta, 13 de março", "Hoje, 08:12", "11 mar, 17:15",
 * "Março de 2025", "0:07".
 *
 * Datas são exibidas no fuso do aparelho. Os `Intl.*Format` ficam em
 * constantes porque criá-los a cada chamada é caro em listas longas.
 */

const LOCALE = "pt-BR";

const moeda = new Intl.NumberFormat(LOCALE, { style: "currency", currency: "BRL" });
const moedaSemCentavos = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: "BRL",
  maximumFractionDigits: 0,
});
const percentual = new Intl.NumberFormat(LOCALE, { style: "percent", maximumFractionDigits: 0 });
const decimal = new Intl.NumberFormat(LOCALE, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: false,
});
const diaMesAno = new Intl.DateTimeFormat(LOCALE, { day: "2-digit", month: "2-digit", year: "numeric" });
const diaSemana = new Intl.DateTimeFormat(LOCALE, { weekday: "long" });
const diaMesExtenso = new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "long" });
const diaMesAnoExtenso = new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "long", year: "numeric" });
const mesAno = new Intl.DateTimeFormat(LOCALE, { month: "long", year: "numeric" });
const mesCurto = new Intl.DateTimeFormat(LOCALE, { month: "short" });
const mesLongo = new Intl.DateTimeFormat(LOCALE, { month: "long" });
const hora = new Intl.DateTimeFormat(LOCALE, { hour: "2-digit", minute: "2-digit" });

const DATA_SEM_HORA = /^(\d{4})-(\d{2})-(\d{2})$/;
const CHAVE_MES = /^(\d{4})-(\d{2})$/;

function maiuscula(texto: string): string {
  return texto.charAt(0).toLocaleUpperCase(LOCALE) + texto.slice(1);
}

// ---------------------------------------------------------------- dinheiro

/**
 * "R$ 1.842,60". Com `{ centavos: false }`, arredonda: "R$ 3.000".
 * O espaço depois de "R$" é não separável, então o valor não quebra linha.
 */
export function formatarMoeda(valor: number, { centavos = true } = {}): string {
  return (centavos ? moeda : moedaSemCentavos).format(valor);
}

/** Valor sem "R$" e sem separador de milhar: `1842.6` → "1842,60" (CSV e busca por valor). */
export function formatarDecimal(valor: number): string {
  return decimal.format(valor);
}

/** Fração para porcentagem: `0.12` → "12%". */
export function formatarPercentual(fracao: number): string {
  return percentual.format(fracao);
}

// ------------------------------------------------------------------- datas

/**
 * Converte o que vem da API em `Date`.
 *
 * Cuidado: `new Date("2025-03-13")` é meia-noite em UTC, que no Brasil vira
 * dia 12 às 21h. Por isso datas sem hora são lidas como meia-noite local.
 */
export function parseData(valor: string | Date): Date {
  if (valor instanceof Date) return valor;
  const semHora = DATA_SEM_HORA.exec(valor);
  if (semHora) return new Date(Number(semHora[1]), Number(semHora[2]) - 1, Number(semHora[3]));
  return new Date(valor);
}

function inicioDoDia(data: Date): Date {
  return new Date(data.getFullYear(), data.getMonth(), data.getDate());
}

/** Diferença em dias de calendário: 0 = mesmo dia, 1 = ontem, -1 = amanhã. */
function diasAtras(data: Date, hoje: Date): number {
  return Math.round((inicioDoDia(hoje).getTime() - inicioDoDia(data).getTime()) / 86_400_000);
}

/** "13/03/2025" */
export function formatarData(valor: string | Date): string {
  return diaMesAno.format(parseData(valor));
}

/** "08:12" */
export function formatarHora(valor: string | Date): string {
  return hora.format(parseData(valor));
}

/** Nome do dia sem "-feira", com maiúscula: "Quinta", "Sábado". */
function nomeDoDia(data: Date): string {
  return maiuscula(diaSemana.format(data).replace("-feira", ""));
}

/**
 * "Quinta, 13 de março" (cabeçalho do Início).
 * Com `{ comAno: true }`: "Quinta, 13 de março de 2025" (Visão geral web).
 */
export function formatarDataExtenso(valor: string | Date, { comAno = false } = {}): string {
  const data = parseData(valor);
  return `${nomeDoDia(data)}, ${(comAno ? diaMesAnoExtenso : diaMesExtenso).format(data)}`;
}

/**
 * "Março de 2025" (títulos de período). Aceita também a chave `2025-03`.
 * Com `{ compacto: true }`: "Março 2025" (seletor de mês da web).
 */
export function formatarMesAno(valor: string | Date, { compacto = false } = {}): string {
  const texto = maiuscula(mesAno.format(dataDoMes(valor)));
  return compacto ? texto.replace(" de ", " ") : texto;
}

/** Nome do mês em minúsculas: "fevereiro". Com `{ curto: true }`: "fev". */
export function formatarNomeDoMes(valor: string | Date, { curto = false } = {}): string {
  const data = dataDoMes(valor);
  return curto ? mesCurto.format(data).replace(".", "") : mesLongo.format(data);
}

/** "11 mar", "09 mar": sem o ponto e o "de" que o `Intl` coloca. */
function diaMesCurto(data: Date): string {
  const dia = String(data.getDate()).padStart(2, "0");
  return `${dia} ${mesCurto.format(data).replace(".", "")}`;
}

/**
 * Dia relativo a hoje: "Hoje", "Ontem" ou "11 mar".
 * Usado nos cabeçalhos dos grupos da lista de despesas.
 */
export function formatarDiaRelativo(valor: string | Date, hoje = new Date()): string {
  const data = parseData(valor);
  const dias = diasAtras(data, hoje);
  if (dias === 0) return "Hoje";
  if (dias === 1) return "Ontem";
  return diaMesCurto(data);
}

/** "Hoje, 08:12", "Ontem, 19:02", "11 mar, 17:15". */
export function formatarDataHoraRelativa(valor: string | Date, hoje = new Date()): string {
  const data = parseData(valor);
  return `${formatarDiaRelativo(data, hoje)}, ${formatarHora(data)}`;
}

/**
 * Chave do mês para filtros e agrupamento: `2025-03`.
 * É o formato do parâmetro `mes` de `GET /api/transacoes`.
 */
export function chaveMes(valor: string | Date): string {
  const data = parseData(valor);
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, "0")}`;
}

/** Primeiro dia (meia-noite local) do mês de uma chave `2025-03` ou de uma data. */
export function dataDoMes(valor: string | Date): Date {
  const chave = typeof valor === "string" ? CHAVE_MES.exec(valor) : null;
  if (chave) return new Date(Number(chave[1]), Number(chave[2]) - 1, 1);
  const data = parseData(valor);
  return new Date(data.getFullYear(), data.getMonth(), 1);
}

/** `true` para uma chave de mês válida (`2025-03`), como a que vem da URL. */
export function ehChaveMes(valor: string | null | undefined): valor is string {
  const chave = valor ? CHAVE_MES.exec(valor) : null;
  return chave !== null && Number(chave[2]) >= 1 && Number(chave[2]) <= 12;
}

/** Soma meses a uma chave: `somarMeses("2025-01", -1)` → `"2024-12"`. */
export function somarMeses(chave: string, meses: number): string {
  const data = dataDoMes(chave);
  return chaveMes(new Date(data.getFullYear(), data.getMonth() + meses, 1));
}

/** Quantidade de dias do mês: `diasNoMes("2025-02")` → 28. */
export function diasNoMes(chave: string): number {
  const data = dataDoMes(chave);
  return new Date(data.getFullYear(), data.getMonth() + 1, 0).getDate();
}

/** Chave do dia (no fuso local) para agrupar lançamentos: `2025-03-13`. */
export function chaveDia(valor: string | Date): string {
  const data = parseData(valor);
  return `${chaveMes(data)}-${String(data.getDate()).padStart(2, "0")}`;
}

// ---------------------------------------------------------------- duração

/** Cronômetro da gravação: `7` → "0:07", `95` → "1:35". */
export function formatarDuracao(segundos: number): string {
  const total = Math.max(0, Math.floor(segundos));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

/** Duração por extenso curto: `220` → "3m 40s", `45` → "45s". */
export function formatarDuracaoExtenso(segundos: number): string {
  const total = Math.max(0, Math.round(segundos));
  const minutos = Math.floor(total / 60);
  const resto = total % 60;
  if (minutos === 0) return `${resto}s`;
  return resto === 0 ? `${minutos}m` : `${minutos}m ${resto}s`;
}
