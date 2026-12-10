import { randomUUID } from "node:crypto";
import { test as base, expect, type APIRequestContext } from "@playwright/test";
import { apagarUsuarios, DOMINIO_EMAIL, PREFIXO_EMAIL } from "./banco";

export const SENHA = "senha-forte-123";

export type Conta = { nome: string; email: string; senha: string };

/** Credenciais novas e únicas. O e-mail segue o padrão que a limpeza reconhece. */
export function novaConta(): Conta {
  return { nome: "Pessoa E2E", email: `${PREFIXO_EMAIL}${randomUUID()}@${DOMINIO_EMAIL}`, senha: SENHA };
}

/** Cadastra pela API, como o front faz: primeiro um GET para ganhar o cookie CSRF. */
async function cadastrarPelaApi(request: APIRequestContext, conta: Conta) {
  await request.get("/api/me");
  const { cookies } = await request.storageState();
  const xsrf = cookies.find((c) => c.name === "XSRF-TOKEN")?.value;
  const resposta = await request.post("/api/auth/cadastro", {
    data: conta,
    headers: xsrf ? { "X-XSRF-TOKEN": xsrf } : {},
  });
  expect(resposta.status(), "cadastro pela API").toBe(201);
}

type Fixtures = {
  /** Gera uma conta que NÃO existe ainda (para testar o cadastro). Apagada ao fim do teste. */
  contaNova: Conta;
  /** Conta já cadastrada, com a sessão do `page` ainda deslogada. Apagada ao fim do teste. */
  contaCadastrada: Conta;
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
    const request = await playwright.request.newContext({ baseURL });
    try {
      await cadastrarPelaApi(request, conta);
      await entregar(conta);
    } finally {
      await request.dispose();
      apagarUsuarios([conta.email]);
    }
  },
});

export { expect };
