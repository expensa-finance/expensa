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

/**
 * Trava contra rodar a limpeza num ambiente de verdade: o cadastro é aberto, e
 * qualquer pessoa poderia criar uma conta `e2e-…@expensa.test` que a varredura
 * apagaria. Só aceita o app em localhost (o padrão e o do CI).
 */
function exigirAmbienteLocal() {
  const alvo = process.env.E2E_BASE_URL;
  if (alvo === undefined) return;
  const host = new URL(alvo).hostname;
  if (!["localhost", "127.0.0.1", "::1", "[::1]"].includes(host)) {
    throw new Error(`Recusado: a limpeza do e2e real só roda contra localhost, e E2E_BASE_URL aponta para "${host}".`);
  }
}

function containerDoBanco(): string {
  exigirAmbienteLocal();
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
    // `-q` esconde as tags (`BEGIN`, `DELETE 3`): sobra só o resultado do `select`.
    ["exec", "-i", containerDoBanco(), "psql", "-q", "-U", USUARIO_DO_BANCO, "-d", BANCO, "-v", "ON_ERROR_STOP=1", "-tA", "-c", sql],
    { encoding: "utf8" },
  ).trim();
}

// Os dados do cliente saem antes do `usuario`, porque as FKs não têm `on delete
// cascade`: primeiro o que aponta para `mensagem` (transação, rascunho, anexo),
// depois a mensagem, as metas, as categorias próprias e as sessões (o principal
// da sessão é o id do usuário). Tabela nova do cliente entra aqui.
//
// Cada `delete` é um comando à parte, na mesma transação: numa CTE única o
// Postgres roda todos sobre a mesma foto do banco, e o `delete from mensagem`
// ainda veria as transações que apontam para ela.
function sqlDeApagar(filtro: string): string {
  const doAlvo = `usuario_id in (select id from usuario where ${filtro})`;
  return `
    begin;
    delete from transacao where ${doAlvo};
    delete from rascunho where ${doAlvo};
    delete from anexo where ${doAlvo};
    delete from mensagem where ${doAlvo};
    delete from orcamento_categoria where ${doAlvo};
    delete from orcamento where ${doAlvo};
    delete from categoria where ${doAlvo};
    delete from spring_session where principal_name in (select id::text from usuario where ${filtro});
    with apagados as (delete from usuario where ${filtro} returning 1)
    select count(*) from apagados;
    commit;`;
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
