# Mocks da API (MSW)

Em desenvolvimento (`pnpm dev`), o [MSW](https://mswjs.io) intercepta as chamadas a `/api` e responde com os dados de [dados.ts](dados.ts). O build de produção não inclui os mocks.

- **Desligar:** `VITE_API_MOCK=false` no `.env.local`. Aí o proxy do Vite manda `/api` para `BACKEND_PROXY_TARGET` (padrão `http://localhost:8080`).
- **Login:** qualquer e-mail com a senha `expensa123`. O app começa logado; depois de "sair", a sessão fica desligada (chave `expensa-mock:sessao` no localStorage).
- **CSRF:** o mock grava o cookie `XSRF-TOKEN` e responde 403 se uma mutação chegar sem o header `X-XSRF-TOKEN`, como o Spring faz.
- **Dados:** ficam em memória e voltam ao estado inicial quando a página recarrega. São os 23 lançamentos do design, com datas relativas a hoje, mais três repetições a cada 18 dias para os meses anteriores terem histórico.
- **Arquivo `public/mockServiceWorker.js`:** gerado pelo MSW. Não edite. Se atualizar o pacote `msw`, rode `pnpm exec msw init public`.

## Contrato simulado

É a proposta do front para o backend. Os schemas Zod em `src/schemas/` validam cada resposta, então qualquer diferença com a API real aparece como erro de parse. Combinar com o backend antes de mudar.

| Método e rota | Corpo | Resposta |
|---|---|---|
| `POST /api/auth/login` | `{ email, senha, lembrar }` | 200 `Usuario` · 401 senha errada |
| `POST /api/auth/cadastro` | `{ nome, email, senha }` | 201 `Usuario` · 409 e-mail já existe |
| `POST /api/auth/logout` | — | 204 |
| `GET /api/me` | — | 200 `Usuario` · 401 sem sessão |
| `GET /api/categorias` | — | 200 `Categoria[]` |
| `GET /api/transacoes?mes=AAAA-MM&categoriaId=&busca=` | — | 200 `Transacao[]`, da mais recente para a mais antiga |
| `GET /api/transacoes/{id}` | — | 200 `Transacao` · 404 |
| `GET /api/orcamento?mes=AAAA-MM` | — | 200 `Orcamento` (`{ mes, limite }`, `limite` nulo se não definido) · 400 mês inválido |
| `POST /api/mensagens` | `multipart/form-data` com o áudio, ou `{ texto }` | 202 `Mensagem` em `PROCESSANDO` |
| `GET /api/mensagens/{id}` | — | 200 `Mensagem` (`RASCUNHO` com o rascunho depois de ~2,5 s) |
| `POST /api/rascunhos/{id}/confirmar` | `ConfirmarRascunhoInput` | 201 `Transacao` |
| `DELETE /api/rascunhos/{id}` | — | 204 (descartar) |

Erros seguem o ProblemDetail do Spring (`application/problem+json`): `{ title, status, detail, erros? }`, em que `erros` é `{ campo: mensagem }`. Mostre ao usuário com `mensagemDeErro(error)` e use `errosDeCampo(error)` nos formulários (ambos de `utils/api.ts`).

## Testar um caso específico

Para ver um estado de erro ou vazio sem mexer nos handlers, sobrescreva uma rota no console do navegador:

```js
const { worker, http, HttpResponse } = await import("/src/mocks/browser.ts");
worker.use(http.get("/api/transacoes", () => HttpResponse.json([])));
// worker.resetHandlers() volta ao normal
```
