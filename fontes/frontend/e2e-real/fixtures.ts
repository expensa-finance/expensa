import { randomUUID } from "node:crypto";
import { test as base, expect, type BrowserContext, type PlaywrightWorkerArgs } from "@playwright/test";
import type { Transacao } from "../src/schemas/transacao";
import { ApiDoUsuario } from "./api";
import { apagarUsuarios, DOMINIO_EMAIL, PREFIXO_EMAIL } from "./banco";
import { DE_FEVEREIRO, DE_MARCO } from "./dados";

export const SENHA = "senha-forte-123";

export type Conta = { nome: string; email: string; senha: string };

/**
 * Contexto de API sem nenhum cookie. O Playwright Test aplica as opções de `use`
 * do teste ao `playwright.request.newContext`, inclusive o `storageState`: sem o
 * estado vazio explícito, o contexto nasceria com a sessão da conta do teste, e
 * um cadastro nele trocaria o id daquela sessão (proteção contra session
 * fixation), deslogando o navegador.
 */
export function contextoDeApiLimpo(playwright: PlaywrightWorkerArgs["playwright"], baseURL: string | undefined) {
  return playwright.request.newContext({ baseURL, storageState: { cookies: [], origins: [] } });
}

/** Credenciais novas e únicas. O e-mail segue o padrão que a limpeza reconhece. */
export function novaConta(): Conta {
  return { nome: "Pessoa E2E", email: `${PREFIXO_EMAIL}${randomUUID()}@${DOMINIO_EMAIL}`, senha: SENHA };
}

type Fixtures = {
  /** Gera uma conta que NÃO existe ainda (para testar o cadastro). Apagada ao fim do teste. */
  contaNova: Conta;
  /** Conta já cadastrada, com a sessão do `page` ainda deslogada. Apagada ao fim do teste. */
  contaCadastrada: Conta;
  /**
   * Conta nova, já logada no `page` (o cadastro abre a sessão). A `api` usa os
   * mesmos cookies do navegador. Para testes que gravam algo. Apagada ao fim.
   */
  contaLogada: { conta: Conta; api: ApiDoUsuario };
  /** Outra pessoa, logada num contexto de API à parte (para testar o isolamento). Apagada ao fim. */
  outraPessoa: ApiDoUsuario;
};

export const test = base.extend<Fixtures>({
  // O Playwright exige desestruturar o primeiro argumento, mesmo sem usar fixtures.
  // eslint-disable-next-line no-empty-pattern
  contaNova: async ({}, entregar) => {
    const conta = novaConta();
    await entregar(conta);
    apagarUsuarios([conta.email]);
  },
  contaCadastrada: async ({ playwright, baseURL }, entregar) => {
    const conta = novaConta();
    // Contexto de API à parte: não compartilha cookies com o `page` do teste.
    const request = await contextoDeApiLimpo(playwright, baseURL);
    try {
      await new ApiDoUsuario(request).cadastrar(conta);
      await entregar(conta);
    } finally {
      await request.dispose();
      apagarUsuarios([conta.email]);
    }
  },
  contaLogada: async ({ page }, entregar) => {
    const conta = novaConta();
    // `page.request` divide os cookies com o navegador: o cadastro já loga o `page`.
    const api = new ApiDoUsuario(page.request);
    try {
      await api.cadastrar(conta);
      await entregar({ conta, api });
    } finally {
      apagarUsuarios([conta.email]);
    }
  },
  outraPessoa: async ({ playwright, baseURL }, entregar) => {
    const conta = novaConta();
    const request = await contextoDeApiLimpo(playwright, baseURL);
    try {
      const api = new ApiDoUsuario(request);
      await api.cadastrar(conta);
      await entregar(api);
    } finally {
      await request.dispose();
      apagarUsuarios([conta.email]);
    }
  },
});

type FixturesDoWorker = {
  /**
   * Conta com os lançamentos de `dados.ts`, criada uma vez por worker (criar
   * cada lançamento passa pela fila e leva alguns segundos). Os testes que a
   * usam só leem: nada de gravar nela.
   */
  contaComLancamentos: {
    conta: Conta;
    estado: Awaited<ReturnType<BrowserContext["storageState"]>>;
    deMarco: Transacao[];
  };
};

/** `test` com o navegador já logado na conta de `contaComLancamentos`. */
export const testComLancamentos = test.extend<object, FixturesDoWorker>({
  contaComLancamentos: [
    async ({ playwright }, entregar, worker) => {
      const conta = novaConta();
      const request = await contextoDeApiLimpo(playwright, worker.project.use.baseURL);
      try {
        const api = new ApiDoUsuario(request);
        await api.cadastrar(conta);
        const criados = await api.lancarTodos([...DE_MARCO, ...DE_FEVEREIRO]);
        const deMarco = criados.slice(0, DE_MARCO.length);
        await entregar({ conta, estado: await request.storageState(), deMarco });
      } finally {
        await request.dispose();
        apagarUsuarios([conta.email]);
      }
    },
    { scope: "worker", timeout: 60_000 },
  ],
  storageState: async ({ contaComLancamentos }, entregar) => entregar(contaComLancamentos.estado),
});

export { expect };
