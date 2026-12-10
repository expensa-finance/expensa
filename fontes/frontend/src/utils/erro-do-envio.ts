/**
 * O que "tentar de novo" faz quando `POST /mensagens` falha, pelo status da resposta.
 *
 * Quando o servidor recusa o próprio áudio, mandar o mesmo arquivo de novo falha igual:
 * - 400: chegou sem áudio;
 * - 413: grande ou longo demais;
 * - 415: não é áudio num formato aceito.
 *
 * Nesses casos a pessoa precisa gravar outro áudio. Nos demais (sem conexão, demora,
 * 429, 5xx), reenviar o mesmo áudio pode dar certo.
 */
export function acaoDoErroDeEnvio(status: number | undefined): "enviar" | "regravar" {
  return status === 400 || status === 413 || status === 415 ? "regravar" : "enviar";
}
