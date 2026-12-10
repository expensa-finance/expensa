import { execFileSync } from "node:child_process";
import { resolve } from "node:path";

/**
 * Limpeza dos dados que os testes reais criam. A API não tem "excluir conta",
 * então apagamos direto no Postgres do compose (`docker compose exec db psql`),
 * pelo socket do container (sem senha).
 *
 * Só mexe em e-mails `e2e-<id>@expensa.test`: nunca toca em conta de verdade.
 */
const RAIZ = resolve(import.meta.dirname, "../../..");
const BANCO = process.env.POSTGRES_DB ?? "expensa";
const USUARIO_DO_BANCO = process.env.POSTGRES_USER ?? "expensa";

export const PREFIXO_EMAIL = "e2e-";
export const DOMINIO_EMAIL = "expensa.test";

const EMAIL_VALIDO = new RegExp(`^${PREFIXO_EMAIL}[a-z0-9-]+@${DOMINIO_EMAIL.replace(".", "\\.")}$`);

function psql(sql: string): string {
  return execFileSync(
    "docker",
    [
      "compose", "-f", resolve(RAIZ, "docker-compose.yaml"), "exec", "-T", "db",
      "psql", "-U", USUARIO_DO_BANCO, "-d", BANCO, "-v", "ON_ERROR_STOP=1", "-tA", "-c", sql,
    ],
    { encoding: "utf8", cwd: RAIZ },
  ).trim();
}

// Sessões primeiro (o principal da sessão é o id do usuário), depois o usuário.
// Se um teste passar a criar dados de cliente (transações etc.), apague-os aqui
// antes do `usuario`: as FKs não têm `on delete cascade`.
function sqlDeApagar(filtro: string): string {
  return `
    with alvo as (select id from usuario where ${filtro}),
    sessoes as (delete from spring_session where principal_name in (select id::text from alvo) returning 1),
    apagados as (delete from usuario where id in (select id from alvo) returning 1)
    select count(*) from apagados;`;
}

/** Apaga as contas de teste informadas (e as sessões delas). Devolve quantas foram. */
export function apagarUsuarios(emails: string[]): number {
  if (emails.length === 0) return 0;
  for (const email of emails) {
    if (!EMAIL_VALIDO.test(email)) throw new Error(`Recusado: "${email}" não é um e-mail de teste e2e.`);
  }
  const lista = emails.map((e) => `'${e}'`).join(", ");
  return Number(psql(sqlDeApagar(`lower(email) in (${lista})`)));
}

/** Varre contas de testes anteriores que não foram apagadas (execução interrompida). */
export function varrerResiduos(): number {
  return Number(psql(sqlDeApagar(`email like '${PREFIXO_EMAIL}%@${DOMINIO_EMAIL}'`)));
}
