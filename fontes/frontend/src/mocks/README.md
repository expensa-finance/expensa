# Mocks da API (MSW)

Em desenvolvimento (`pnpm dev`), o [MSW](https://mswjs.io) intercepta as chamadas a `/api` e responde com os dados de [dados.ts](dados.ts). O build de produção não inclui os mocks.

- **Desligar:** `VITE_API_MOCK=false` no `.env.local`. Aí o proxy do Vite manda `/api` para `BACKEND_PROXY_TARGET` (padrão `http://localhost:8082`).
- **Login:** qualquer e-mail com a senha `expensa123`. O app começa logado; depois de "sair", a sessão fica desligada (chave `expensa-mock:sessao` no localStorage).
- **CSRF:** o mock grava o cookie `XSRF-TOKEN` e responde 403 se uma mutação chegar sem o header `X-XSRF-TOKEN`, como o Spring faz.
- **Dados:** ficam em memória e voltam ao estado inicial quando a página recarrega. São os 23 lançamentos do design, com datas relativas a hoje, mais três repetições a cada 18 dias para os meses anteriores terem histórico.
- **Arquivo `public/mockServiceWorker.js`:** gerado pelo MSW. Não edite. Se atualizar o pacote `msw`, rode `pnpm exec msw init public`.

## Contrato simulado

É a proposta do front para o backend. Os schemas Zod em `src/schemas/` validam cada resposta, então qualquer diferença com a API real aparece como erro de parse. Combinar com o backend antes de mudar.

| Método e rota | Corpo | Resposta |
|---|---|---|
| `POST /api/auth/login` | `{ email, senha, lembrar }` | 200 `Usuario` · 401 senha errada ou conta bloqueada (5 falhas, `detail` traz o tempo) · 403 conta suspensa |
| `POST /api/auth/cadastro` | `{ nome, email, senha }` | 201 `Usuario` · 400 campo inválido · 409 e-mail já existe (`erros.email`) |
| `POST /api/auth/logout` | — | 204 |
| `GET /api/me` | — | 200 `Usuario` · 401 sem sessão |
| `GET /api/categorias` | — | 200 `Categoria[]` |
| `GET /api/transacoes?mes=AAAA-MM&categoriaId=&busca=` | — | 200 `Transacao[]`, da mais recente para a mais antiga |
| `GET /api/transacoes/{id}` | — | 200 `Transacao` · 404 |
| `GET /api/orcamento?mes=AAAA-MM` | — | 200 `Orcamento` (`{ mes, limite, categorias: [{ categoriaId, limite }] }`; sem metas, `limite` nulo e lista vazia) · 400 mês inválido |
| `PUT /api/orcamento?mes=AAAA-MM` | `SalvarOrcamentoInput` (`{ limite, categorias }`, substitui as metas do mês) | 200 `Orcamento` · 400 mês, valor ou categoria inválidos |
| `POST /api/mensagens` | `multipart/form-data` com o áudio, ou `{ texto }` | 202 `Mensagem` em `PROCESSANDO` |
| `GET /api/mensagens/{id}` | — | 200 `Mensagem` (`RASCUNHO` com o rascunho depois de ~2,5 s) |
| `POST /api/rascunhos/{id}/confirmar` | `ConfirmarRascunhoInput` | 201 `Transacao` |
| `DELETE /api/rascunhos/{id}` | — | 204 (descartar) |

Erros seguem o ProblemDetail do Spring (`application/problem+json`): `{ title, status, detail, erros? }`, em que `erros` é `{ campo: mensagem }`. Mostre ao usuário com `mensagemDeErro(error)` e use `errosDeCampo(error)` nos formulários (ambos de `utils/api.ts`).

## Auth: conferido contra a API real

Login, cadastro, logout e `GET /api/me` foram conferidos com `VITE_API_MOCK=false` (PR de integração de auth). O cookie `XSRF-TOKEN` já vem na resposta 401 do primeiro `GET /api/me`, antes do primeiro `POST`. Limites dos campos (iguais aos do backend): nome até 100, e-mail até 254, senha de 8 a 72 no cadastro e até 200 no login.

## Leitura e orçamento: conferidos contra a API real

Início, Despesas, Relatórios e Orçamento foram conferidos com `VITE_API_MOCK=false` (PR de integração das fases 2 e 3 do backend). O `e2e-real/contrato.spec.ts` passa cada resposta pelos schemas daqui, e o `leitura.spec.ts` e o `orcamento.spec.ts` cobrem as telas. Não houve diferença de contrato. O que vale saber:

- **Filtros:** as telas só mandam `?mes=`. Categoria, forma de pagamento e busca são filtradas no front, sobre a lista do mês. O `categoriaId` e a `busca` da API existem e seguem as mesmas regras (sem acento, por descrição ou valor), mas ninguém os usa hoje.
- **Mês:** sem `mes`, a API devolve o mês atual, não tudo. O mês de um lançamento é decidido no fuso de Brasília: 23h30 do dia 31 (já dia 1º em UTC) fica no mês 31.
- **`dataHora`:** sai com o offset (`2025-03-31T23:30:00-03:00`), sem fração de segundo.
- **Dinheiro:** número com duas casas (`120.00`), também na resposta do `PUT /api/orcamento` (antes, as metas por categoria saíam como `600.5`).
- **Orçamento:** as metas por categoria voltam na ordem das categorias, não na ordem enviada. Os erros por campo usam o caminho do Zod: `limite`, `categorias.0.limite` e `categorias.0.categoriaId` ("Categoria não encontrada."). O formulário só recebe esses erros do servidor quando a validação do front deixa passar, como no caso da categoria.

## Testar um caso específico

Para ver um estado de erro ou vazio sem mexer nos handlers, sobrescreva uma rota no console do navegador:

```js
const { worker, http, HttpResponse } = await import("/src/mocks/browser.ts");
worker.use(http.get("/api/transacoes", () => HttpResponse.json([])));
// worker.resetHandlers() volta ao normal
```

## Do mock para o backend (A4: registrar por voz)

O que revisar quando o backend tiver os endpoints de mensagens e rascunhos. Os hooks ficam em `src/services/` (`use-enviar-mensagem-mutation.ts`, `use-mensagem-query.ts`, `use-rascunho-mutations.ts`, `use-gravador.ts`).

**Integrado em 2026-12-10, com o `ProcessadorFalso` do backend (sem IA).** Conferido com `VITE_API_MOCK=false`: gravar, enviar, polling, revisar, salvar e descartar, mais os erros 400, 413, 415, 429 e 404 de outro usuário. Todas as respostas passam nos schemas Zod. Com a IA no worker (Fase 5 do `fontes/backend/PLAN.md`), o front também trata o item 7. Falta conferir o fluxo com uma chave da OpenAI de verdade.

1. **Desligar o mock:** `VITE_API_MOCK=false` no `.env.local`, com `BACKEND_PROXY_TARGET` apontando para a API. Mantenha `VITE_BACKEND_BASE_URL` vazio (mesma origem, por causa do cookie CSRF).
2. **`POST /api/mensagens` (multipart):** o front manda os campos `audio` (arquivo, nome fixo `gravacao`), `mimeType` e `duracaoSegundos`. A duração vai em **segundos inteiros**: com casa decimal (`2.7`), o backend responde 400. O backend ignora o `mimeType` e detecta o tipo pelo conteúdo. Resposta esperada: 202 com `{ id, tipo, status: "PROCESSANDO", rascunho: null, erro: null }`.
3. **Tipos de áudio:** aceitar `audio/webm`, `audio/mp4` e `audio/ogg` por magic bytes; 415 para o resto e 413 para arquivo grande (acima de 5 MB) ou áudio longo (acima de 60 s). O mock só recusa, como o backend, o envio sem áudio e a duração que não é inteira (400). Nos erros 400, 413 e 415, o botão da tela vira "gravar de novo", porque reenviar o mesmo áudio falharia de novo (`utils/erro-do-envio.ts`).
4. **`id` do rascunho:** o front já usa `mensagem.rascunho.id` em `/rascunhos/{id}` (confirmar e descartar) e o id da mensagem em `/mensagens/{id}`. No mock os dois são iguais; no backend podem ser diferentes, sem mudança no front.
5. **Propriedade dos dados:** `GET /mensagens/{id}` e `/rascunhos/{id}/*` só para o dono (`usuario_id` da sessão), com 404 para os demais. Rate limit em `POST /mensagens`: o front deve tratar **429** com a mensagem do `detail`.
6. **Polling:** o front consulta a cada 1,5 s enquanto `PROCESSANDO` e avisa aos 15 s que está demorando e desiste aos 150 s, que cobrem as três tentativas do worker (`use-registro-por-voz.ts`). Se a resposta chegar depois, o rascunho ainda aparece. Ajustar `INTERVALO_MS` em `use-mensagem-query.ts` se o worker for mais lento ou mais rápido que os ~2,5 s do mock. Com SSE no futuro, só esse hook muda.
7. **Erros da IA:** `status: "ERRO"` com `erro` em pt-BR (sem vazar o erro do provedor). O mock nunca devolve `ERRO`: teste com `worker.use(...)` (ver acima).
8. **Campos nulos:** o rascunho pode vir com valor, categoria etc. nulos; confira que o backend manda `null` e não omite a chave (o Zod exige a chave).
9. **Confirmar:** `POST /rascunhos/{id}/confirmar` recebe `ConfirmarRascunhoInput` e devolve 201 com a `Transacao`. O backend deve validar de novo (valor positivo, categoria do usuário ou padrão) e ignorar qualquer `usuarioId` vindo do cliente.
10. **Cache:** depois de confirmar, o front invalida `["transacoes"]` e `["orcamento"]`. Se o backend mudar outras rotas afetadas, incluir aqui.
11. **Mock continua:** `TEMPO_PROCESSAMENTO_MS` e `rascunhoDeExemplo` em `handlers.ts` seguem em uso, porque o `pnpm dev` com mock e os testes e2e (Playwright) rodam sempre com o MSW.
12. **Rascunhos esquecidos:** quem sai da tela de confirmar pelo botão Voltar deixa um rascunho `RASCUNHO` no servidor (só "Descartar gravação" chama `DELETE`). O backend deve expirar rascunhos antigos.
13. **`GET /transacoes/{id}`:** a tela "Despesa salva" (`/app/registrar/sucesso?transacao=<id>`) busca o lançamento por essa rota; ela precisa devolver 404 para lançamento de outro usuário.
