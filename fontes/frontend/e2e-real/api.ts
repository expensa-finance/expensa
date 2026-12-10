import { expect, type APIRequestContext, type APIResponse } from "@playwright/test";
import type { z } from "zod";
import { categoriaListSchema } from "../src/schemas/categoria";
import { problemaSchema } from "../src/schemas/comum";
import { mensagemSchema } from "../src/schemas/mensagem";
import { orcamentoSchema, type SalvarOrcamentoInput } from "../src/schemas/orcamento";
import { transacaoListSchema, transacaoSchema, type FormaPagamento, type Transacao } from "../src/schemas/transacao";
import type { Conta } from "./fixtures";

/**
 * A API real vista por um usuário, com o cookie de sessão e o CSRF como o front
 * manda. Toda resposta passa pelo schema Zod do front: uma diferença de contrato
 * derruba o teste aqui, com o caminho do campo errado na mensagem.
 */
export class ApiDoUsuario {
  private readonly request: APIRequestContext;
  private cacheDeCategorias?: ReturnType<ApiDoUsuario["categorias"]>;

  constructor(request: APIRequestContext) {
    this.request = request;
  }

  /** O valor do cookie `XSRF-TOKEN`, pedido antes ao `/api/me` se ainda não houver. */
  private async xsrf(): Promise<Record<string, string>> {
    let { cookies } = await this.request.storageState();
    if (!cookies.some((c) => c.name === "XSRF-TOKEN")) {
      await this.request.get("/api/me");
      ({ cookies } = await this.request.storageState());
    }
    const valor = cookies.find((c) => c.name === "XSRF-TOKEN")?.value;
    return valor ? { "X-XSRF-TOKEN": valor } : {};
  }

  async cadastrar(conta: Conta) {
    const resposta = await this.request.post("/api/auth/cadastro", { data: conta, headers: await this.xsrf() });
    expect(resposta.status(), "cadastro pela API").toBe(201);
  }

  get(caminho: string, params?: Record<string, string | number>) {
    return this.request.get(caminho, { params });
  }

  async put(caminho: string, corpo: unknown, params?: Record<string, string>) {
    return this.request.put(caminho, { data: corpo, params, headers: await this.xsrf() });
  }

  async post(caminho: string, corpo: unknown) {
    return this.request.post(caminho, { data: corpo, headers: await this.xsrf() });
  }

  async categorias() {
    return lerJson(await this.get("/api/categorias"), 200, categoriaListSchema);
  }

  async transacoes(mes: string) {
    return lerJson(await this.get("/api/transacoes", { mes }), 200, transacaoListSchema);
  }

  async salvarOrcamento(mes: string, metas: SalvarOrcamentoInput) {
    return lerJson(await this.put("/api/orcamento", metas, { mes }), 200, orcamentoSchema);
  }

  /**
   * Cria um lançamento pelo único caminho que a API tem: manda uma mensagem de
   * texto, espera o rascunho (o worker roda a fila a cada poucos segundos) e
   * confirma com os campos escolhidos, como quem revisa o rascunho na tela.
   */
  async lancar(lancamento: NovoLancamento): Promise<Transacao> {
    return this.confirmar(await this.enviar(lancamento), lancamento);
  }

  /**
   * Vários lançamentos. Os envios vão um por vez: hoje o `POST /api/mensagens`
   * segura uma conexão do banco e pede outra para pôr o job na fila, e uns dez
   * envios simultâneos esgotam o pool da API (ver o `PLAN.md` do backend). A
   * espera pelo rascunho e a confirmação correm em paralelo.
   */
  async lancarTodos(lancamentos: NovoLancamento[]): Promise<Transacao[]> {
    const ids: number[] = [];
    for (const lancamento of lancamentos) ids.push(await this.enviar(lancamento));
    return Promise.all(ids.map((id, i) => this.confirmar(id, lancamentos[i])));
  }

  /** Manda a descrição como mensagem de texto e devolve o id da mensagem. */
  private async enviar(lancamento: NovoLancamento): Promise<number> {
    const enviada = await lerJson(
      await this.post("/api/mensagens", { texto: lancamento.descricao }),
      202,
      mensagemSchema,
    );
    return enviada.id;
  }

  private async confirmar(mensagemId: number, lancamento: NovoLancamento): Promise<Transacao> {
    const mensagem = await this.esperarRascunho(mensagemId);
    const { categoria, ...resto } = lancamento;
    this.cacheDeCategorias ??= this.categorias();
    const categoriaId = (await this.cacheDeCategorias).find((c) => c.nome === categoria)?.id;
    expect(categoriaId, `categoria "${categoria}"`).toBeDefined();
    return lerJson(
      await this.post(`/api/rascunhos/${mensagem.rascunho!.id}/confirmar`, {
        conta: null,
        formaPagamento: null,
        ...resto,
        categoriaId,
      }),
      201,
      transacaoSchema,
    );
  }

  private async esperarRascunho(id: number) {
    let mensagem: z.infer<typeof mensagemSchema> | undefined;
    await expect
      .poll(
        async () => {
          mensagem = await lerJson(await this.get(`/api/mensagens/${id}`), 200, mensagemSchema);
          return mensagem.status;
        },
        { message: `mensagem ${id} virar rascunho`, timeout: 30_000, intervals: [500] },
      )
      .toBe("RASCUNHO");
    return mensagem!;
  }
}

/** Um lançamento para criar. A categoria vai pelo nome; `dataHora` com offset. */
export type NovoLancamento = {
  valor: number;
  descricao: string;
  categoria: string;
  dataHora: string;
  formaPagamento?: FormaPagamento | null;
  conta?: string | null;
};

/** Confere o status e passa o corpo pelo schema do front. */
export async function lerJson<T>(resposta: APIResponse, status: number, schema: z.ZodType<T>): Promise<T> {
  const texto = await resposta.text();
  expect(resposta.status(), `${resposta.url()} respondeu: ${texto}`).toBe(status);
  const lido = schema.safeParse(JSON.parse(texto));
  expect(lido.success ? [] : lido.error.issues, `contrato de ${resposta.url()}`).toEqual([]);
  return lido.data!;
}

/** Erro no formato ProblemDetail, como o `api.ts` do front lê. */
export function lerProblema(resposta: APIResponse, status: number) {
  return lerJson(resposta, status, problemaSchema);
}
