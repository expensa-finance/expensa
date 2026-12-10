# E2E contra a API real

Testa o front e o backend juntos (Nginx + API Spring + Postgres). Nada é simulado. Os testes com o mock ficam em `e2e/`.

## Rodar

Na raiz do repositório, com o `.env` criado a partir do `.env.exemple`:

```bash
docker compose --profile completo up -d --build   # banco, API e app em http://localhost:8080
cd fontes/frontend
pnpm test:e2e:real
```

Se a porta 8082 estiver ocupada (por exemplo, pela API de `./mvnw spring-boot:run`), suba o compose com `API_PORT=18082`. Para testar outro endereço, defina `E2E_BASE_URL`.

Para iterar sem reconstruir imagens, dá para rodar contra o fluxo do dia a dia (`./mvnw spring-boot:run` e `VITE_API_MOCK=false pnpm dev`): `E2E_BASE_URL=http://localhost:5173 pnpm test:e2e:real`. Antes do PR, rode contra o compose completo, como o CI.

## O que cobre

| Arquivo | O quê |
|---|---|
| `auth.spec.ts` | Cadastro, login, bloqueio após 5 falhas, logout e "lembrar de mim" |
| `contrato.spec.ts` | Só API: cada resposta de categorias, transações e orçamento passa pelo schema Zod do front; 401 sem sessão, 400 com o caminho do campo, 404 e isolamento entre duas pessoas |
| `leitura.spec.ts` | Início, Despesas e Relatórios com lançamentos de verdade e uma conta vazia |
| `orcamento.spec.ts` | Metas gravadas no servidor: sobrevivem ao recarregar, aparecem no Início, apagar a global, copiar do mês anterior |

## No CI

O workflow `.github/workflows/testes-e2e-real.yml` faz o mesmo passo a passo: gera uma senha descartável para o banco, sobe o compose completo, espera a API responder, roda `pnpm test:e2e:real` e publica o relatório (`relatorio-playwright-real`). Em falha, mostra os logs dos containers. No fim, derruba tudo e apaga os volumes.

## Dados criados e limpeza

- Cada teste usa uma conta própria, `e2e-<uuid>@expensa.test` (`fixtures.ts`), então os testes rodam em paralelo sem depender uns dos outros.
- Ao fim de cada teste, a fixture apaga a conta, os dados dela (transações, rascunhos, anexos, mensagens, metas e categorias próprias) e as sessões direto no Postgres (`docker exec ... psql` no container `db` do compose, em `banco.ts`; não precisa do `.env`). A API não tem "excluir conta". Se o compose usar outro nome de projeto, defina `COMPOSE_PROJECT_NAME`.
- `global-setup.ts` e `global-teardown.ts` varrem qualquer `e2e-%@expensa.test` que sobrou (execução interrompida).
- A limpeza recusa e-mail fora do padrão `e2e-…@expensa.test`: nunca toca em conta de verdade.
- Tabela nova do cliente entra em `sqlDeApagar`, antes do `usuario`: as chaves estrangeiras não têm `on delete cascade`.
- Os lançamentos são criados pela API, como no app: mensagem de texto, espera do rascunho e confirmação com os campos escolhidos (`api.ts`). Os valores ficam em `dados.ts`, num mês passado (`2025-03`), para não dependerem de hoje.

## Escrever um teste

Importe `test` e `expect` de `./fixtures`, não de `@playwright/test`. As fixtures:

- `contaNova`: e-mail ainda não cadastrado.
- `contaCadastrada`: já existe, com o navegador deslogado.
- `contaLogada`: conta nova, já logada no `page`, com a `api` dela (mesmos cookies do navegador). Use quando o teste grava algo.
- `outraPessoa`: uma segunda conta, logada num contexto de API à parte, para testar o isolamento.
- `testComLancamentos` (em vez de `test`): o navegador já entra na conta com os lançamentos de `dados.ts`, criada uma vez por worker. Só para testes que leem.

Cuidados:

- **Contexto de API novo:** use `contextoDeApiLimpo`, não `playwright.request.newContext` direto. O Playwright aplica o `storageState` do teste ao contexto novo, que nasceria com a sessão do navegador. Um cadastro nele troca o id daquela sessão (proteção contra session fixation) e desloga o navegador.
- **Muitos envios ao mesmo tempo:** crie vários lançamentos com `api.lancarTodos`, que manda as mensagens uma por vez. Uns dez `POST /api/mensagens` simultâneos esgotam o pool de conexões da API (pendência no `PLAN.md` do backend).
- **Erros de contrato:** `lerJson` mostra o caminho do campo que não bateu com o schema. Uma falha ali é diferença de contrato, não do teste.
