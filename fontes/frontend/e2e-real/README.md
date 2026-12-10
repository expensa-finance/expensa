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

## No CI

O workflow `.github/workflows/testes-e2e-real.yml` faz o mesmo passo a passo: gera uma senha descartável para o banco, sobe o compose completo, espera a API responder, roda `pnpm test:e2e:real` e publica o relatório (`relatorio-playwright-real`). Em falha, mostra os logs dos containers. No fim, derruba tudo e apaga os volumes.

## Dados criados e limpeza

- Cada teste usa uma conta própria, `e2e-<uuid>@expensa.test` (`fixtures.ts`), então os testes rodam em paralelo sem depender uns dos outros.
- Ao fim de cada teste, a fixture apaga a conta e as sessões dela direto no Postgres (`docker exec ... psql` no container `db` do compose, em `banco.ts`; não precisa do `.env`). A API não tem "excluir conta". Se o compose usar outro nome de projeto, defina `COMPOSE_PROJECT_NAME`.
- `global-setup.ts` e `global-teardown.ts` varrem qualquer `e2e-%@expensa.test` que sobrou (execução interrompida).
- A limpeza recusa e-mail fora do padrão `e2e-…@expensa.test`: nunca toca em conta de verdade.
- Se um teste passar a criar dados de cliente (transações, mensagens, metas), apague-os em `sqlDeApagar` antes do `usuario`: as chaves estrangeiras não têm `on delete cascade`.

## Escrever um teste

Importe `test` e `expect` de `./fixtures`, não de `@playwright/test`. Use `contaNova` (e-mail ainda não cadastrado) ou `contaCadastrada` (já existe, com o navegador deslogado).
