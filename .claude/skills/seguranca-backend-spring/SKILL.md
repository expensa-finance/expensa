---
name: seguranca-backend-spring
description: Boas práticas seguras para o backend Spring Boot do Expensa (validação de entrada, Flyway, JPA, configuração, erros). Use ao criar controllers, DTOs, entidades, migrations ou mexer em application.properties e docker-compose.yaml.
---

# Backend Spring seguro

Código em `fontes/backend` (Spring Boot 4, Java 25, Maven, PostgreSQL 16, Flyway).

## Entrada e saída

- **DTOs próprios** (records) para entrada e saída. Nunca expor entidade JPA no controller nem aceitar entidade como `@RequestBody`.
- Validar com Bean Validation (`@Valid`, `@NotBlank`, `@Size`, `@Positive`, `@Email`) em todo DTO de entrada. Limite tamanho de strings e de listas.
- Valores em dinheiro com `BigDecimal` (nunca `double`) e escala definida.
- Erros no formato `ProblemDetail` (RFC 9457), com o campo `detail` em pt-BR, que o frontend lê. Sem stack trace nem mensagem de exceção interna na resposta.

## Banco

- Schema **só por Flyway** (`src/main/resources/db/migration/V<n>__descricao.sql`). `spring.jpa.hibernate.ddl-auto=validate`. Nunca editar migration já aplicada: crie outra.
- Consultas com parâmetros (JPQL/Spring Data/`:nome`). **Nunca concatenar** string em SQL.
- Toda tabela do cliente tem `usuario_id bigint not null` com FK e índice começando por ele (ver skill `seguranca-auth-sessao`).
- A aplicação conecta com usuário do Postgres que não é dono das tabelas.

## Configuração

- **Sem segredo literal** em `application.properties` ou `docker-compose.yaml`: use `${VARIAVEL}`. Ver skill `seguranca-secrets-env`.
- `spring.jpa.show-sql=false` fora de dev (hoje está `true`: trate como pendência).
- Perfil de produção: `server.error.include-message=never`, `include-stacktrace=never`, actuator restrito.
- No `docker-compose.yaml`, não publicar a porta do Postgres em produção.
- CORS: não usar `*` com credenciais. A API deve ficar na mesma origem do frontend.

## Logs

- Não logar senha, cookie, token CSRF, conteúdo de áudio/foto/PDF nem texto completo das mensagens do usuário.

## Testes

- Teste de integração para cada endpoint novo: sem login (401), usuário errado (404), entrada inválida (400).
- Rodar com `./mvnw test` em `fontes/backend`.
