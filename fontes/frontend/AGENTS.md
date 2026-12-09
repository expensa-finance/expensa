# Expensa — Frontend

Chat web e painel do Expensa, um SaaS multi-tenant de gastos com IA. A fonte da verdade é `../../ARCHITECTURE.md`.

## Stack
- React 19, TypeScript, Vite 8 (plugin SWC), PWA (planejado). Node `>=26.14` (`.nvmrc`), **pnpm 12**.
- React Router 8: importe de `react-router`. As rotas ficam em `src/router.tsx` (`createBrowserRouter`).
- TanStack Query para estado de servidor, Zod para validação, Sonner para toasts, Tailwind v4 via `@tailwindcss/vite` (sem `tailwind.config`; a config fica em `src/index.css`).

## Comandos
- `pnpm dev` · `pnpm build` · `pnpm lint`
- O `build` faz o type-check com o TypeScript 7 (pacote `typescript7`). O `typescript` 6 atende o editor e o ESLint. Não troque o script por um `tsc` simples.
- Pacote novo que roda script de build no install precisa entrar em `allowBuilds` no `pnpm-workspace.yaml`.

## Convenções
- Estrutura: `pages`, `components`, `services` (chamadas à API por domínio), `schemas` (Zod), `providers`, `utils`.
- HTTP sempre pela instância `api` de `src/utils/api.ts`; dados do servidor sempre via TanStack Query (`queryClient` em `src/utils/queryClient.ts`), sem fetch em `useEffect`.
- TS estrito com `verbatimModuleSyntax` e `erasableSyntaxOnly`: use `import type` e não use `enum`, `namespace` nem parameter properties.

## Integração com o backend
- Em produção o Nginx serve o build estático e encaminha `/api/*` para a API na mesma origem. Login por cookie de sessão, sem JWT e sem CORS.
- O CSRF chega no cookie `XSRF-TOKEN`, que o axios devolve sozinho no header `X-XSRF-TOKEN` (só funciona na mesma origem).
- Nunca envie `tenant_id`: o backend pega do usuário logado.
- **Chat = registrar.** Texto, áudio (MediaRecorder), foto (câmera) e PDF vão em `POST /api/mensagens` (multipart), que responde `202 { id }`. Faça polling a cada 1–2 s em `GET /api/mensagens/{id}` até o status sair de `PROCESSANDO`, depois mostre o rascunho com Confirmar, Editar e Cancelar (`POST /api/rascunhos/{id}/confirmar`).
- **Painel = consultar.** Saldo, resumo, extrato e categorias leem a API direto, sem IA.
- Roles: `ADMIN` vê o tenant inteiro e gerencia usuários e categorias; `USUARIO` vê só os próprios lançamentos.

## Armadilhas atuais
- `api.ts` usa `VITE_BACKEND_BASE_URL ?? "/api"`: com a variável vazia (como no `.env.exemple`), a baseURL vira `""`, e não `/api`.
- Ainda não há proxy `/api` no `vite.config.ts` para o dev.
- Restos do template: `name` "front-template" no `package.json`, favicon `tre-ce.ico` e `<title>` vazio.
