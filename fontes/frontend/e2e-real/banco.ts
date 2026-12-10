import { execFileSync } from "node:child_process";

/**
 * Limpeza dos dados que os testes reais criam. A API não tem "excluir conta",
 * então apagamos direto no Postgres do compose (`docker exec ... psql`), pelo
 * socket do container (sem senha). Achamos o container pelas labels do compose,
 * em vez de usar `docker compose exec`, que exigiria o `.env` da raiz (ele
 * interpola `POSTGRES_PASSWORD` mesmo só para entrar no container).
 *
 * Só mexe em e-mails `e2e-<id>@expensa.test`: nunca toca em conta de verdade.
 */
const PROJETO_COMPOSE = process.env.COMPOSE_PROJECT_NAME ?? "expensa";
const BANCO = process.env.POSTGRES_DB ?? "expensa";
const USUARIO_DO_BANCO = process.env.POSTGRES_USER ?? "expensa";

export const PREFIXO_EMAIL = "e2e-";
export const DOMINIO_EMAIL = "expensa.test";

const EMAIL_VALIDO = new RegExp(`^${PREFIXO_EMAIL}[a-z0-9-]+@${DOMINIO_EMAIL.replace(".", "\\.")}$`);

function containerDoBanco(): string {
  const ids = execFileSync(
    "docker",
    [
      "ps", "-q",
      "--filter", `label=com.docker.compose.project=${PROJETO_COMPOSE}`,
      "--filter", "label=com.docker.compose.service=db",
    ],
    { encoding: "utf8" },
  )
    .split("\n")
    .filter(Boolean);
  if (ids.length !== 1) {
    throw new Error(
      `Esperava 1 container "db" do projeto compose "${PROJETO_COMPOSE}" no ar, achei ${ids.length}. ` +
        "Suba o banco (docker compose up -d) ou defina COMPOSE_PROJECT_NAME.",
    );
  }
  return ids[0];
}

function psql(sql: string): string {
  return execFileSync(
    "docker",
    ["exec", "-i", containerDoBanco(), "psql", "-U", USUARIO_DO_BANCO, "-d", BANCO, "-v", "ON_ERROR_STOP=1", "-tA", "-c", sql],
    { encoding: "utf8" },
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
