# Expensa — Backend

API do Expensa, um SaaS de gastos com IA. Todos os usuários ficam nas mesmas tabelas, separados pela coluna `usuario_id` (não há tenant). A fonte da verdade é `../../ARCHITECTURE.md`; leia antes de mudar estrutura, segurança ou modelo de dados.

## Stack
- Java 25, Spring Boot 4.2, monólito modular. Data JPA, Flyway, PostgreSQL 17, Spring Security, Lombok.
- Boot 4 mudou nomes de starters e APIs (ex.: `spring-boot-starter-webmvc`). Confira a doc atual em vez de confiar no que vale para o Boot 3.
- Fila: JobRunr 9 (`jobrunr-spring-boot-4-starter`), com as tabelas no Postgres criadas pelo próprio JobRunr (fora do Flyway).
- Spring AI 2.1 (OpenAI) está no `pom.xml`, ligado só no perfil `ia`. PDFBox continua fora. Os testes usam Testcontainers.

## Comandos
- `./mvnw spring-boot:run`: ativa o perfil `dev` e sobe só o `db` do `docker-compose.yaml` da raiz (precisa do Docker). O `compose.yaml` deste diretório sobe a API, o worker e o Postgres 17.
- `./mvnw test` · `./mvnw package`

## Estrutura
- Pacote raiz `com.expensa.backend`, um subpacote por módulo: `usuario`, `categoria`, `mensagem`, `ingestao`, `transacao`, `orcamento`. O que é transversal (erros, segurança, configuração) fica em `comum`.
- Dentro de cada módulo, os enums ficam em `enums/` e cada subdomínio em uma subpasta própria (ex.: `usuario/auth`).
- Nomes de domínio, tabelas e colunas em português.
- `api` e `worker` usam a mesma imagem. O `Dockerfile` sobe com o perfil `api` (enfileira, sem IA). O `worker` não abre porta HTTP, processa a fila e é o único que recebe `OPENAI_API_KEY`.
- Fluxo de registro: `POST /api/mensagens` enfileira um job e responde `202`, o worker grava um rascunho, o front faz polling em `GET /api/mensagens/{id}` e confirma em `POST /api/rascunhos/{id}/confirmar`. O painel lê direto do banco, sem IA.
- Datas em UTC no banco (`timestamptz`, `Instant`). O mês e o dia de um lançamento são decididos no fuso `FusoHorario.BRASIL` (`comum/tempo`), e a resposta sai com o offset (`-03:00`). Para "agora", injete o `Clock`.
- Busca sem acento: grave a versão normalizada com `TextoDeBusca.normalizar` (`comum/texto`), como `transacao.descricao_busca`, em vez de depender da extensão `unaccent`.
- Erros em ProblemDetail (`comum/erro`): `detail` em pt-BR e, na validação, `erros: { campo: mensagem }`. Campo de item de lista sai no formato do Zod (`categorias.0.limite`), que o front usa para achar o campo do formulário. Para recusar algo que só o banco sabe (categoria de outro usuário, item repetido), lance `EntradaInvalidaException` com os erros por campo.
- Ingestão (`ingestao/`): `mensagens/` (envio e consulta), `rascunhos/` (confirmar e descartar) e `processamento/` (job da fila, `ProcessadorDeMensagem` e limpezas). Sem o perfil `ia`, o processador é o `ProcessadorFalso`; com o perfil, o `ProcessadorComIa` transcreve o áudio e extrai o gasto pela OpenAI. Falha temporária da OpenAI volta para a fila (no máximo 3 tentativas); falha de conta ou de leitura marca `ERRO` com um texto fixo, sem a mensagem do provedor. O job só busca a mensagem com o `usuarioId` que veio no pedido e chama a IA fora da transação.
- Áudio: tipo detectado pelos magic bytes (`FormatoDeAudioEnum`), guardado em `anexo` (bytea) e apagado quando a mensagem é confirmada, descartada ou dá erro.
- Schema só via Flyway, em `src/main/resources/db/migration/V{n}__descricao.sql`. Nunca edite uma migração já aplicada.

## Isolamento entre usuários: regras que não podem quebrar
- O `usuario_id` vem **sempre** da sessão, nunca de header, URL ou corpo. O controller recebe o usuário com `@AuthenticationPrincipal` e passa o `usuarioId` aos services como parâmetro explícito. Não há contexto próprio (`TenantContext`, `ThreadLocal`, `ScopedValue`).
- As tabelas do cliente (`mensagem`, `rascunho`, `transacao`, `orcamento`) têm `usuario_id bigint not null` com FK para `usuario`. Em `categoria`, `usuario_id` nulo marca as categorias padrão, que valem para todos. `role` é global.
- Os repositórios dessas tabelas só têm métodos que recebem o usuário (`findByIdAndUsuarioId`, `findAllByUsuarioIdAnd...`); nunca `findById` sozinho. Ao gravar, o service preenche `usuario_id` com o valor da sessão e ignora o que vier no DTO.
- Jobs do JobRunr recebem `usuarioId` por parâmetro e o repassam aos mesmos services.
- Enfileire job **depois do commit e fora da transação** (`FilaDeMensagens.enfileirar`, que recusa rodar dentro de uma). O JobRunr pega outra conexão do pool: dentro da transação, cada requisição seguraria duas, e envios simultâneos travariam a API.
- Toda migração nova de tabela do cliente leva: `usuario_id bigint not null` com FK, índices começando por `usuario_id` e `unique` incluindo `usuario_id` (a exceção é `usuario.email`, único na plataforma). Quando uma tabela aponta para outra do cliente, use FK composta `(id, usuario_id)` para o banco recusar a mistura de usuários.
- Acessar um recurso de outro usuário devolve `404`, não `403`, para não revelar que o id existe.
- Row Level Security é opcional (ver `ARCHITECTURE.md`, seção 5) e ainda não está ligado.

## Segurança
- Sessão com cookie (Spring Session JDBC), CSRF com `CookieCsrfTokenRepository`, bcrypt via `DelegatingPasswordEncoder`, bloqueio após 5 falhas.
- Configuração em `comum/seguranca/SegurancaConfig`. Login e cadastro são endpoints próprios (`usuario/auth/AuthController`) que abrem a sessão pelo `SessaoService`; o logout é o do Spring (`POST /api/auth/logout`). Só `POST /api/auth/login` e `/api/auth/cadastro` são liberados sem sessão.
- Uma role por usuário: `USUARIO` (o cliente, vê só os próprios dados) ou `ADMIN` (a equipe do Expensa: gerencia planos e contas, sem acessar os lançamentos dos clientes). Use `@PreAuthorize("hasRole('ADMIN')")`.
- No cadastro, a API cria só o `usuario`, com role `USUARIO` e plano `FREE`. As categorias padrão já aparecem para ele porque são globais.

## Armadilhas atuais
- Testes de endpoint com sessão: use o `Navegador` (`src/test/.../suporte`), que guarda os cookies `SESSION` e `XSRF-TOKEN` e manda o header CSRF como o front.
- O `compose.yaml` fixa `postgres:17-alpine`, a mesma versão da arquitetura. O volume não sobe em uma imagem mais antiga: o Postgres não lê um diretório criado por uma major maior.
- O `docker-compose.yaml` da raiz usa `postgres:16-alpine`; a arquitetura fixa a versão 17.
- Os testes com banco (`@SpringBootTest`, `@DataJpaTest`) sobem um Postgres pelo Testcontainers (`TestcontainersConfiguration`), então precisam do Docker.
