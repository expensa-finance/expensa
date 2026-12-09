# Expensa — Backend

API do Expensa, um SaaS multi-tenant de gastos com IA. A fonte da verdade é `../../ARCHITECTURE.md`; leia antes de mudar estrutura, segurança ou modelo de dados.

## Stack
- Java 25, Spring Boot 4.2, monólito modular. Data JPA, Flyway, PostgreSQL 17, Spring Security, Lombok.
- Boot 4 mudou nomes de starters e APIs (ex.: `spring-boot-starter-webmvc`). Confira a doc atual em vez de confiar no que vale para o Boot 3.
- Previstos mas ainda fora do `pom.xml`: JobRunr, Spring AI (OpenAI/Gemini), Spring Session JDBC, PDFBox, Testcontainers.

## Comandos
- `./mvnw spring-boot:run`: sobe o Postgres pelo `compose.yaml` (precisa do Docker).
- `./mvnw test` · `./mvnw package`

## Estrutura
- Pacote raiz `com.expensa.backend`, um subpacote por módulo: `seguranca`, `tenant`, `mensagem`, `ingestao`, `transacao`, `categoria`, `relatorio`.
- Nomes de domínio, tabelas e colunas em português.
- `api` e `worker` usam a mesma imagem e mudam só o perfil Spring (`org.jobrunr.background-job-server.enabled`). A IA roda só no worker.
- Fluxo de registro: `POST /api/mensagens` enfileira um job e responde `202`, o worker grava um rascunho, o front faz polling em `GET /api/mensagens/{id}` e confirma em `POST /api/rascunhos/{id}/confirmar`. O painel lê direto do banco, sem IA.
- Schema só via Flyway, em `src/main/resources/db/migration/V{n}__descricao.sql`. Nunca edite uma migração já aplicada.

## Multi-tenant: regras que não podem quebrar
- O `tenant_id` vem **sempre** do usuário autenticado (`TenantContext`), nunca de header, URL ou corpo.
- As entidades de negócio (`usuario`, `categoria`, `mensagem`, `transacao`) têm `tenantId` com `@TenantId`. As tabelas `tenant` e `role` são globais.
- Row Level Security em toda tabela de negócio, com `SET LOCAL app.tenant_id` no início de cada transação. A app conecta com um usuário do Postgres que não é dono das tabelas.
- Jobs do JobRunr recebem `tenantId` por parâmetro, e o worker abre e fecha o `TenantContext` ao redor do processamento.
- Toda migração nova de tabela de negócio leva: `tenant_id uuid not null` com FK, policy RLS, índices começando por `tenant_id`, e `unique` incluindo `tenant_id` (a exceção é `usuario.email`, único na plataforma).
- Acessar um recurso de outro tenant devolve `404`.

## Segurança
- Sessão com cookie (Spring Session JDBC), CSRF com `CookieCsrfTokenRepository`, bcrypt via `DelegatingPasswordEncoder`, bloqueio após 5 falhas.
- Uma role por usuário: `ADMIN` (dono da conta, vê o tenant inteiro) ou `USUARIO` (vê só os próprios dados: filtre também por `usuario_id`). Use `@PreAuthorize("hasRole('ADMIN')")`.
- No cadastro, o `tenant`, o primeiro `usuario` (`ADMIN`) e as categorias padrão são criados numa única transação.

## Armadilhas atuais
- Ainda não existe config do Security, então todo endpoint exige autenticação (senha gerada no log).
- O `compose.yaml` usa `postgres:latest`; a arquitetura fixa a versão 17.
- `BackendApplicationTests` (`@SpringBootTest`) precisa de um banco: o Docker Compose não sobe em testes e o Testcontainers ainda não está no `pom.xml`.
