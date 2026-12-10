import { delay, http, HttpResponse } from "msw";
import { cadastroSchema, loginSchema } from "../schemas/auth";
import { confirmarRascunhoSchema, type Mensagem, type Rascunho } from "../schemas/mensagem";
import { salvarOrcamentoSchema, type Orcamento } from "../schemas/orcamento";
import type { Transacao } from "../schemas/transacao";
import { api } from "../utils/api";
import { chaveMes, ehChaveMes } from "../utils/formatters";
import {
  categoriaPorId,
  categoriasMock,
  criarOrcamentosMock,
  criarTransacoesMock,
  SENHA_MOCK,
  usuarioMock,
} from "./dados";

/**
 * Contrato da API simulado pelo MSW em desenvolvimento.
 * Rotas: ver `README.md` desta pasta. Os dados ficam em memória e voltam ao
 * estado inicial quando a página recarrega; só a sessão fica no localStorage.
 */

const base = api.defaults.baseURL ?? "/api";
const url = (caminho: string) => `${base}${caminho}`;

/** Quanto tempo a "IA" leva para transformar a mensagem em rascunho. */
const TEMPO_PROCESSAMENTO_MS = 2500;

// ------------------------------------------------------------------ estado

const CHAVE_SESSAO = "expensa-mock:sessao";
/** Começa logado, para dar para ver as telas antes do login existir (A3). */
const estaLogado = () => localStorage.getItem(CHAVE_SESSAO) !== "0";
const definirSessao = (logado: boolean) => localStorage.setItem(CHAVE_SESSAO, logado ? "1" : "0");

let transacoes: Transacao[] = criarTransacoesMock();
const orcamentos = criarOrcamentosMock();
const mensagens = new Map<number, { mensagem: Mensagem; criadaEm: number }>();
let proximoId = 1000;

// --------------------------------------------------------------- respostas

function problema(status: number, detail: string, erros?: Record<string, string>) {
  return HttpResponse.json(
    { title: detail, status, detail, ...(erros && { erros }) },
    { status, headers: { "Content-Type": "application/problem+json" } },
  );
}

/** Erros do Zod no formato `{ campo: mensagem }`, como o backend deve mandar. */
function errosPorCampo(issues: { path: PropertyKey[]; message: string }[]) {
  return Object.fromEntries(issues.map((i) => [i.path.join("."), i.message]));
}

/**
 * Faz o papel do Spring Security: 403 se o header CSRF não bater com o cookie
 * (só em mutações) e 401 sem sessão (exceto nas rotas públicas).
 */
function bloqueio(request: Request, cookies: Record<string, string>, { publica = false } = {}) {
  if (request.method !== "GET" && request.headers.get("X-XSRF-TOKEN") !== cookies["XSRF-TOKEN"]) {
    return problema(403, "Token CSRF ausente ou inválido.");
  }
  if (!publica && !estaLogado()) return problema(401, "Sessão expirada. Entre novamente.");
  return null;
}

function rascunhoDeExemplo(id: number): Rascunho {
  return {
    id,
    transcricao: "Gastei quarenta e dois reais e noventa no mercado Bom Preço no crédito",
    valor: 42.9,
    descricao: "Mercado Bom Preço",
    categoria: categoriaPorId(2),
    formaPagamento: "CREDITO",
    conta: "Nubank 4421",
    dataHora: new Date().toISOString(),
    confianca: 0.98,
    duracaoAudioSegundos: 7,
  };
}

/** Avança a mensagem de PROCESSANDO para RASCUNHO depois do tempo de processamento. */
function estadoAtual(id: number): Mensagem | undefined {
  const registro = mensagens.get(id);
  if (!registro) return undefined;
  const { mensagem, criadaEm } = registro;
  if (mensagem.status === "PROCESSANDO" && Date.now() - criadaEm >= TEMPO_PROCESSAMENTO_MS) {
    mensagem.status = "RASCUNHO";
    mensagem.rascunho = rascunhoDeExemplo(id);
  }
  return mensagem;
}

// ---------------------------------------------------------------- handlers

export const handlers = [
  // Autenticação
  http.post(url("/auth/login"), async ({ request, cookies }) => {
    await delay();
    const bloqueado = bloqueio(request, cookies, { publica: true });
    if (bloqueado) return bloqueado;

    const corpo = loginSchema.safeParse(await request.json());
    if (!corpo.success) return problema(400, "Confira os dados informados.", errosPorCampo(corpo.error.issues));
    if (corpo.data.senha !== SENHA_MOCK) return problema(401, "E-mail ou senha incorretos.");

    definirSessao(true);
    return HttpResponse.json({ ...usuarioMock, email: corpo.data.email });
  }),

  http.post(url("/auth/cadastro"), async ({ request, cookies }) => {
    await delay();
    const bloqueado = bloqueio(request, cookies, { publica: true });
    if (bloqueado) return bloqueado;

    const corpo = cadastroSchema.safeParse(await request.json());
    if (!corpo.success) return problema(400, "Confira os dados informados.", errosPorCampo(corpo.error.issues));
    if (corpo.data.email === usuarioMock.email) {
      return problema(409, "Já existe uma conta com esse e-mail.", { email: "E-mail já cadastrado." });
    }

    definirSessao(true);
    return HttpResponse.json(
      { ...usuarioMock, id: proximoId++, nome: corpo.data.nome, email: corpo.data.email },
      { status: 201 },
    );
  }),

  http.post(url("/auth/logout"), async ({ request, cookies }) => {
    await delay();
    const bloqueado = bloqueio(request, cookies);
    if (bloqueado) return bloqueado;
    definirSessao(false);
    return new HttpResponse(null, { status: 204 });
  }),

  http.get(url("/me"), async ({ request, cookies }) => {
    await delay();
    return bloqueio(request, cookies) ?? HttpResponse.json(usuarioMock);
  }),

  // Categorias
  http.get(url("/categorias"), async ({ request, cookies }) => {
    await delay();
    return bloqueio(request, cookies) ?? HttpResponse.json(categoriasMock);
  }),

  // Orçamento: ?mes=AAAA-MM. Cada mês tem as próprias metas, sem herdar do anterior.
  http.get(url("/orcamento"), async ({ request, cookies }) => {
    await delay();
    const bloqueado = bloqueio(request, cookies);
    if (bloqueado) return bloqueado;
    const mes = new URL(request.url).searchParams.get("mes");
    if (!ehChaveMes(mes)) return problema(400, "Informe o mês no formato AAAA-MM.", { mes: "Mês inválido." });
    return HttpResponse.json(orcamentos.get(mes) ?? { mes, limite: null, categorias: [] });
  }),

  http.put(url("/orcamento"), async ({ request, cookies }) => {
    await delay();
    const bloqueado = bloqueio(request, cookies);
    if (bloqueado) return bloqueado;
    const mes = new URL(request.url).searchParams.get("mes");
    if (!ehChaveMes(mes)) return problema(400, "Informe o mês no formato AAAA-MM.", { mes: "Mês inválido." });

    const corpo = salvarOrcamentoSchema.safeParse(await request.json());
    if (!corpo.success) return problema(400, "Confira os dados informados.", errosPorCampo(corpo.error.issues));
    if (corpo.data.categorias.some((c) => !categoriaPorId(c.categoriaId))) {
      return problema(400, "Categoria inválida.", { categorias: "Categoria inválida." });
    }

    const orcamento: Orcamento = { mes, ...corpo.data };
    orcamentos.set(mes, orcamento);
    return HttpResponse.json(orcamento);
  }),

  // Transações: ?mes=AAAA-MM&categoriaId=1&busca=texto
  http.get(url("/transacoes"), async ({ request, cookies }) => {
    await delay();
    const bloqueado = bloqueio(request, cookies);
    if (bloqueado) return bloqueado;

    const params = new URL(request.url).searchParams;
    const mes = params.get("mes");
    const categoriaId = params.get("categoriaId");
    const busca = params.get("busca")?.trim().toLocaleLowerCase("pt-BR");

    const resultado = transacoes
      .filter((t) => !mes || chaveMes(t.dataHora) === mes)
      .filter((t) => !categoriaId || t.categoria.id === Number(categoriaId))
      .filter(
        (t) =>
          !busca ||
          t.descricao.toLocaleLowerCase("pt-BR").includes(busca) ||
          t.valor.toFixed(2).replace(".", ",").includes(busca.replace("r$", "").trim()),
      )
      .sort((a, b) => b.dataHora.localeCompare(a.dataHora));

    return HttpResponse.json(resultado);
  }),

  http.get(url("/transacoes/:id"), async ({ request, cookies, params }) => {
    await delay();
    const bloqueado = bloqueio(request, cookies);
    if (bloqueado) return bloqueado;
    const transacao = transacoes.find((t) => t.id === Number(params.id));
    return transacao ? HttpResponse.json(transacao) : problema(404, "Lançamento não encontrado.");
  }),

  // Mensagens: o áudio (ou texto) vira job; o front consulta até virar rascunho.
  http.post(url("/mensagens"), async ({ request, cookies }) => {
    await delay();
    const bloqueado = bloqueio(request, cookies);
    if (bloqueado) return bloqueado;

    const ehAudio = request.headers.get("Content-Type")?.startsWith("multipart/form-data") ?? false;
    if (ehAudio) {
      // As mesmas recusas do backend: sem áudio, ou duração que não é um inteiro.
      const form = await request.formData();
      if (!(form.get("audio") instanceof Blob)) {
        return problema(400, "Confira os campos destacados.", { audio: "Envie o áudio." });
      }
      const duracao = form.get("duracaoSegundos");
      if (duracao !== null && !/^\d+$/.test(String(duracao))) {
        return problema(400, "Confira os campos destacados.", { duracaoSegundos: "Valor inválido." });
      }
    }
    const id = proximoId++;
    const mensagem: Mensagem = {
      id,
      tipo: ehAudio ? "AUDIO" : "TEXTO",
      status: "PROCESSANDO",
      rascunho: null,
      erro: null,
    };
    mensagens.set(id, { mensagem, criadaEm: Date.now() });
    return HttpResponse.json(mensagem, { status: 202 });
  }),

  http.get(url("/mensagens/:id"), async ({ request, cookies, params }) => {
    await delay(150);
    const bloqueado = bloqueio(request, cookies);
    if (bloqueado) return bloqueado;
    const mensagem = estadoAtual(Number(params.id));
    return mensagem ? HttpResponse.json(mensagem) : problema(404, "Mensagem não encontrada.");
  }),

  // Rascunhos: o id do rascunho é o mesmo da mensagem neste mock.
  http.post(url("/rascunhos/:id/confirmar"), async ({ request, cookies, params }) => {
    await delay();
    const bloqueado = bloqueio(request, cookies);
    if (bloqueado) return bloqueado;

    const mensagem = estadoAtual(Number(params.id));
    if (!mensagem?.rascunho || mensagem.status !== "RASCUNHO") return problema(404, "Rascunho não encontrado.");

    const corpo = confirmarRascunhoSchema.safeParse(await request.json());
    if (!corpo.success) return problema(400, "Confira os dados informados.", errosPorCampo(corpo.error.issues));
    const categoria = categoriaPorId(corpo.data.categoriaId);
    if (!categoria) return problema(400, "Categoria inválida.", { categoriaId: "Categoria inválida." });

    const transacao: Transacao = {
      id: proximoId++,
      tipo: "DESPESA",
      valor: corpo.data.valor,
      descricao: corpo.data.descricao,
      categoria,
      formaPagamento: corpo.data.formaPagamento,
      conta: corpo.data.conta,
      dataHora: corpo.data.dataHora,
      origem: mensagem.tipo === "AUDIO" ? "AUDIO" : "TEXTO",
      duracaoAudioSegundos: mensagem.rascunho.duracaoAudioSegundos,
    };
    transacoes = [transacao, ...transacoes];
    mensagem.status = "CONFIRMADA";
    return HttpResponse.json(transacao, { status: 201 });
  }),

  http.delete(url("/rascunhos/:id"), async ({ request, cookies, params }) => {
    await delay();
    const bloqueado = bloqueio(request, cookies);
    if (bloqueado) return bloqueado;
    return mensagens.delete(Number(params.id))
      ? new HttpResponse(null, { status: 204 })
      : problema(404, "Rascunho não encontrado.");
  }),
];
