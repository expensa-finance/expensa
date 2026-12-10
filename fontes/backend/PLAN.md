# Expensa: plano do backend e da integração

O que falta para o front conversar com o backend de verdade, e como duas pessoas podem fazer isso em paralelo. Cada etapa cabe em um ou dois PRs pequenos. O backend das Fases 0 a 4 já está pronto, então o trabalho agora é principalmente **ligar o front e achar diferenças de contrato**. Do backend, faltam o worker com IA (Fase 5) e o acabamento (Fase 6).

Referências:

- Contrato da API: os schemas Zod em `fontes/frontend/src/schemas/` e a tabela de rotas em `fontes/frontend/src/mocks/README.md`. Os schemas validam cada resposta, então qualquer campo diferente vira erro de parse no front.
- Arquitetura e isolamento: `ARCHITECTURE.md`, seções 4 e 5, e o `AGENTS.md` do backend (descreve o que existe hoje).
- Regras de segurança: as skills em `.claude/skills/seguranca-*`.

## Onde estamos

| Fase | Estado |
|---|---|
| 0. Base da API (erros, configuração) | Feita |
| 1. Autenticação e sessão | Feita |
| 2. Categorias e transações (leitura) | Feita |
| 3. Orçamento | Feita |
| 4. Mensagens e rascunhos, com `ProcessadorFalso` | Feita |
| 5. Worker e IA | **Falta** |
| 6. Acabamento (deploy, CI, admin, lançamento manual) | **Falta** |

Integração das telas com a API real:

| Etapa | Estado |
|---|---|
| Auth (fase 1) | Feita (#76), com e2e real |
| Início, Despesas e Relatórios (fase 2) | Conferida, com e2e real (`contrato.spec.ts` e `leitura.spec.ts`). Sem diferença de contrato |
| Orçamento (fase 3) | Conferida, com e2e real (`orcamento.spec.ts`). Só a escala do dinheiro na resposta do `PUT` mudou (ver abaixo) |
| Registrar por voz (fase 4) | Integrado com o `ProcessadorFalso` (#75). Falta a IA (fase 5) |

O `e2e-real/contrato.spec.ts` passa cada resposta pelos schemas Zod do front. Diferença de contrato nova aparece ali, com o caminho do campo.

**Pendência para a Pessoa B (`ingestao/`): o `POST /api/mensagens` esgota o pool de conexões com uns dez envios simultâneos.** O `FilaDeMensagens` enfileira o job num `@TransactionalEventListener` (depois do commit), mas a conexão da transação JPA só é devolvida depois que os listeners rodam. O `enqueue` do JobRunr pede uma segunda conexão ao mesmo pool (Hikari, 10 conexões), e com cerca de 10 requisições ao mesmo tempo todas ficam segurando uma conexão e esperando outra. Resultado: 30 s parado e 500 (`Connection is not available, request timed out after 30000ms`). Achado no e2e real, que agora manda as mensagens uma por vez (`api.lancarTodos`). Caminhos possíveis: enfileirar fora da transação (no controller, depois do service) ou dar ao JobRunr um `DataSource` próprio. Aumentar o pool só adia o problema.

Pela revisão de segurança do #79, isso é um **risco de indisponibilidade**, e o rate limit não protege:

- **Limite furável:** o limite de 10 por minuto é "conta e depois insere" (`exigirDentroDoLimite`), sem lock. Envios simultâneos do mesmo usuário leem a mesma contagem e passam todos.
- **Qualquer um consegue:** o cadastro é aberto. Uma conta nova com uns dez envios simultâneos trava o pool por 30 s e derruba a API para todo mundo, leituras incluídas.
- **Áudio piora:** o áudio de até 5 MB é lido com a conexão já presa.

**Resolver antes da fase 5**, porque com a IA cada envio passa a custar dinheiro. O que fazer:

- Enfileirar fora da transação.
- Tornar o limite atômico (`pg_advisory_xact_lock(usuarioId)` no início do service, ou um balde em memória por usuário).
- Baixar o `spring.datasource.hikari.connection-timeout` para 3 a 5 s, para falhar rápido.
- Confirmar que a `LimpezaDeMensagens` recupera uma mensagem cujo `enqueue` falhou depois do commit.
- Cobrir o `confirmar` com um valor de três casas, esperando 400. O `TransacaoEntity.setValor` usa `setScale(2, UNNECESSARY)` e confia nessa validação.

Desvios do plano original, para ninguém procurar o que não existe:

- **Migrations:** V6 (Spring Session), V7 (`descricao_busca`), V8 (`orcamento_categoria`) e V9 (`anexo`). Não há `unaccent`: a busca sem acento usa a coluna `descricao_busca`.
- **`GET /api/me`:** só `login` e `cadastro` são liberados sem sessão. O `/me` exige sessão. A Pessoa A confere na integração que o cookie `XSRF-TOKEN` chega ao front antes do primeiro `POST` de login.
- **Orçamento:** `PUT` com `limite` nulo apaga a meta global. As metas por categoria ficam em `orcamento_categoria`.
- **Rascunho descartado:** a mensagem, o rascunho e o anexo são apagados (sem status `DESCARTADA`).
- **JobRunr:** cria e migra as próprias tabelas (fora do Flyway). A API ainda roda o job server; o perfil `worker` é da Fase 5.
- **Perfis:** existe `application-dev.properties`. Não existe `application-prod.properties`.
- **Porta da API:** 8082, igual ao `BACKEND_PROXY_TARGET` do Vite.

## Ambiente para integrar

### Fluxo do dia a dia

Só o banco no Docker, API e front fora dele, com recarga automática. É o fluxo mais rápido, porque nada precisa ser reconstruído:

```bash
cd fontes/backend && ./mvnw spring-boot:run   # perfil dev: sobe só o `db` do compose da raiz e a API na 8082
cd fontes/frontend && pnpm dev                # http://localhost:5173, com VITE_API_MOCK=false no .env.local
```

O conjunto completo (`docker compose --profile completo up -d --build`: banco, API e app com Nginx) serve para **validar antes do PR e para demonstração**. Ele reconstrói a imagem a cada mudança, sem hot reload, então não serve para iterar.

### Um compose só e a porta do banco

O dia a dia usa o `docker-compose.yaml` da raiz (decisão 9). O `fontes/backend/compose.yaml` continua nesta branch: sobe a API, o worker e o Postgres 17.

- **Banco:** `127.0.0.1:5433` (`POSTGRES_PORT`, padrão 5433), volume `dados-postgres`, no compose da raiz. O compose do backend publica na 5432, volume `postgres_data`.
- **Variáveis:** a API lê o `.env` da raiz (`spring.config.import`). O `fontes/backend/.env`, se existir, vence. O `.env.example` do backend deixa `POSTGRES_PASSWORD` vazio e usa a porta 5432, a do `compose.yaml`.
- **Profiles:** `db` sobe sempre. `api` e `web` só com `--profile completo`. Por isso o `spring-boot:run`, que sobe o compose sozinho, sobe só o banco.
- **Antes (para entender relatos antigos):** o compose do backend publicava o banco na 5432, em todas as interfaces, com o volume `postgres_data`. Quem tinha dados lá não os verá no banco novo.
- **Se o app completo estiver no ar,** pare-o antes do `spring-boot:run`: a API dele usa a mesma 8082.
- **Cookie e CSRF:** `COOKIE_SEGURO=false` em HTTP local. `CSRF_ATIVO=false` só para testar a API no Postman ou no curl. O front roda sempre com CSRF ligado.

### O mock é tudo ou nada

Conferido em `src/main.tsx` e `src/mocks/browser.ts`:

- Um só flag, `VITE_API_MOCK`. Só o valor `false` desliga o MSW, e isso vale para todas as rotas de uma vez.
- Com o mock ligado, ele responde `/api` inteiro, com sessão falsa no `localStorage` e cookie `XSRF-TOKEN` falso.
- Misturar (rotas reais e rotas simuladas) até seria possível, mas exigiria editar `handlers.ts`, e o cookie falso e a sessão falsa não valem na API real.
- **Consequência:** assim que a auth real estiver integrada, as duas pessoas passam a `VITE_API_MOCK=false` e cada uma integra suas telas. Antes disso, o front não fala com a API. Por isso o **primeiro PR de integração é o de auth**.
- Os testes e2e (Playwright) rodam sempre com o mock, e continuam assim.

## Divisão em duas pessoas

**Passo 0, juntos (cerca de meio dia):** recriar o `.env` da raiz a partir do `.env.exemple`, subir o banco e conferir que `VITE_API_MOCK=false` abre o app. O compose e as portas já vêm resolvidos por este PR.

### Pessoa A: auth, leitura e orçamento (front primeiro)

Um PR por item, em branches `feat/integra-<tela>`:

1. **Auth.** Entrar, criar conta, sair e `GET /api/me`. Tratar 401 e 409, e o par `XSRF-TOKEN` e `X-XSRF-TOKEN`. **Destrava todo o resto.**
2. **Início, Despesas e Relatórios.** `GET /api/categorias`, `GET /api/transacoes` (mês, categoria, busca) e `GET /api/transacoes/{id}`. Conferir chaves nulas, `dataHora` com offset e dinheiro como número.
3. **Orçamento.** `GET` e `PUT /api/orcamento`, a barra de limite do Início e os erros por campo (`categorias.0.limite`).
4. Atualizar `src/mocks/README.md` e `docs/TAREFAS.md` das telas integradas.

### Pessoa B: voz e IA (backend primeiro)

1. **Fase 5 no backend**, que não depende do front enquanto a auth não sai (testar com curl e `CSRF_ATIVO=false`): Spring AI, perfis `api` e `worker`, serviço `worker` no compose, prompt com o texto do usuário como dado e validação da saída.
2. **Depois do PR de auth da Pessoa A**, integrar o fluxo de voz e texto no front: `POST /api/mensagens` (multipart e JSON), o polling, confirmar e descartar rascunho, e os erros 413, 415 e 429. O checklist está em `src/mocks/README.md` ("Do mock para o backend"). Primeiro com o `ProcessadorFalso`, depois com a IA real.
3. **Fase 6:** CI, deploy, healthcheck e revisão de segurança.

### Regras para não esbarrar

- **Dono de cada área.** A: auth, transações, orçamento e as telas correspondentes. B: `ingestao/`, `mensagem/`, `pom.xml` (Spring AI) e o compose.
- **Arquivos compartilhados** (`SegurancaConfig`, `application.properties`, `schemas/`, `docs/TAREFAS.md`, `mocks/README.md`): PR pequeno e rápido, avisando o outro antes.
- **Diferença de contrato:** quem achar abre o PR do lado que está errado. Em geral é o DTO, porque o schema Zod é o contrato. Se for mudar o schema, combinar antes.
- PR pequeno e `rebase` na `main` todo dia. Cada PR roda `./mvnw test` (backend) ou `pnpm lint && pnpm build` (front).

## Convenções para todas as fases

- **Sufixos das classes:** `XEntity`, `XController`, `XDto`, `XEnum`. Repositórios e serviços seguem como `XRepository` e `XService`.
- **Pacotes por módulo:** `usuario`, `categoria`, `mensagem`, `ingestao`, `transacao`, `orcamento`. O que é transversal fica em `comum` (erros, segurança, configuração).
- **De onde vem o usuário:** o `usuario_id` sai **sempre** da sessão, pelo `@AuthenticationPrincipal` no controller, e chega aos services como parâmetro explícito. Nunca vem do corpo, da URL ou de um header. Os repositórios das tabelas do cliente só têm métodos com `usuarioId`, como `findByIdAndUsuarioId`. Recurso de outro usuário devolve **404**, não 403.
- **DTOs:**
  - Usar `record`, com Bean Validation na entrada.
  - Nunca expor a entity no JSON.
  - Campo sem valor sai como `null`, nunca omitido, porque o Zod exige a chave. Por isso, nada de `@JsonInclude(NON_NULL)`.
- **Datas:** `dataHora` sai em ISO 8601 com offset (`-03:00`), no fuso `America/Sao_Paulo` (`FusoHorario.BRASIL`).
- **Dinheiro:** `BigDecimal` com escala 2, que o Jackson serializa como número. Os setters das entidades (`TransacaoEntity.setValor`, `OrcamentoEntity.setLimite`, `OrcamentoCategoriaEntity.setLimite`) normalizam com `setScale(2)`: sem isso, a resposta de um `PUT` lida da sessão do Hibernate sai com a escala da entrada (`600.5`).
- **Mês:** recebido como `?mes=AAAA-MM`, convertido para `YearMonth` e com 400 se vier inválido.
- **Testes:** cada endpoint ganha pelo menos um teste de integração (MockMvc com Testcontainers) e um teste de isolamento entre dois usuários.
- **Commits:** sem segredo e sem `.env` real.

---

## Fases 0 a 4: concluídas

O detalhe do que foi feito está no `git log` e no `AGENTS.md`. Resumo do que existe:

- **Base:** `ProblemDetail` em pt-BR com `erros: { campo: mensagem }`, handlers em `comum/erro`, sem stack trace nas respostas, limite de upload de 5 MB.
- **Auth:** sessão por cookie (Spring Session JDBC), CSRF por cookie, bcrypt, bloqueio após 5 falhas, `POST /api/auth/{cadastro,login,logout}` e `GET /api/me`.
- **Leitura:** `GET /api/categorias`, `GET /api/transacoes` e `GET /api/transacoes/{id}`.
- **Orçamento:** `GET` e `PUT /api/orcamento?mes=AAAA-MM`.
- **Ingestão:** `POST` e `GET /api/mensagens`, `POST /api/rascunhos/{id}/confirmar` e `DELETE /api/rascunhos/{id}`. Áudio detectado por magic bytes e guardado em `anexo` (bytea), rate limit por usuário, fila JobRunr e limpezas recorrentes.

Pendência conhecida: falta `application-prod.properties`. Entra na Fase 6.

---

## Fase 5: worker e IA

Branch: `feature/worker-ia`. Skills: `seguranca-upload-ia` e `seguranca-secrets-env`. Responsável: Pessoa B.

### 5.1 Perfis `api` e `worker`

- A mesma imagem, com dois perfis:
  - `api`: `org.jobrunr.background-job-server.enabled=false` e `org.jobrunr.dashboard.enabled=false`;
  - `worker`: `background-job-server.enabled=true`, sem servidor web (`spring.main.web-application-type=none`) ou com porta interna só para health check.
- O `docker-compose.yaml` da raiz ganha o serviço `worker`, no profile `completo`, com a mesma imagem e `SPRING_PROFILES_ACTIVE=worker`.

### 5.2 Contexto no worker

- O job recebe `usuarioId` e `mensagemId` como parâmetros, gravados pela API ao enfileirar, e repassa o `usuarioId` aos services, do mesmo jeito que os controllers fazem.
- Ele carrega a mensagem com `findByIdAndUsuarioId` e nunca com `findById` sozinho. (Já é assim no `ProcessarMensagemJob`; manter.)

### 5.3 Spring AI

- **Provedor:** OpenAI ou Gemini, a decidir. A chave vem só de variável de ambiente, documentada em `.env.example` sem valor.
- **Transcrição:** áudio para texto, com o modelo de transcrição do provedor e o idioma `pt`.
- **Extração estruturada:** texto para um `GastoExtraidoDto { valor, descricao, categoria (nome entre as do usuário), formaPagamento, conta, dataHora, confianca }`, com saída estruturada (`BeanOutputConverter` ou `entity(...)` do `ChatClient`).
  - O prompt de sistema traz as categorias do usuário, a data e hora atuais no fuso de São Paulo e a regra de devolver `null` no que não souber.
  - O texto do usuário entra **como dado**, delimitado, nunca como instrução, para se proteger de prompt injection.
- **Validação da saída:**
  - valor positivo com 2 casas;
  - categoria convertida para um id usável (senão `null`);
  - forma de pagamento dentro do enum;
  - `confianca` entre 0 e 1;
  - descrição cortada em 140 caracteres e conta em 60.
- **Foto e PDF:** ficam fora por ora, porque o front só manda áudio e texto.
- A implementação entra no lugar do `ProcessadorFalso`, atrás da interface `ProcessadorDeMensagem`, ligada por propriedade (o falso continua útil em `dev`).

### 5.4 Falhas

- Timeout por chamada, de 30 s por exemplo, e até 2 tentativas do JobRunr, só para erros temporários.
- Erro definitivo marca a mensagem com `marcarErro` e um texto em pt-BR ("Não entendi o valor. Tente falar de novo."), sem repassar a mensagem do provedor.
- Logs sem o conteúdo do áudio nem a transcrição completa.

### 5.5 Testes

- O provedor de IA é mockado (um `ChatModel` falso), com casos de saída válida, saída com campos nulos, saída inválida e exceção.
- O job usa o `usuarioId` certo e não lê mensagem de outro usuário.

**Pronto quando:** um áudio real vira rascunho com valor, descrição e categoria preenchidos.

---

## Fase 6: acabamento

Branch: `feature/deploy-e-testes`, ou várias menores.

### 6.1 Deploy

- O `Dockerfile` já existe. Conferir o `HEALTHCHECK` e as opções de memória da JVM.
- Compose de produção com `api`, `worker` e `db`, sem porta do banco exposta. Criar o `application-prod.properties`.
- Actuator só com `health`, protegido ou numa porta interna.
- O usuário do Postgres da aplicação não deve ser dono das tabelas. Isso é pré-requisito para o RLS.

### 6.2 CI

- Já existe `.github/workflows/ci.yml` (testes, build, Trivy e Sonar). Conferir que roda `./mvnw -B verify` com Testcontainers em todo PR que toca `fontes/backend/**`.

### 6.3 Segurança extra (opcional)

- **RLS no Postgres:** policies `isolamento_usuario` em `mensagem`, `rascunho`, `transacao`, `orcamento` e `orcamento_categoria`, com `SET LOCAL app.usuario_id` no início de cada transação. Como não há contexto próprio, o id viria do `SecurityContextHolder` na API e do parâmetro do job no worker; avaliar o custo antes de adotar.
- **Cabeçalhos de segurança:** CSP, `X-Content-Type-Options`, `Referrer-Policy`. O Spring Security já manda a maioria.
- Revisão com o agente `revisor-de-seguranca` antes de cada PR.

### 6.4 Área do ADMIN (quando houver tela)

- Endpoints sob `/api/admin/**` com `@PreAuthorize("hasRole('ADMIN')")`: listar usuários (sem os lançamentos), suspender e reativar, mudar o plano e ver métricas de uso.
- Criar o primeiro admin por migration ou comando, nunca por endpoint aberto.

### 6.5 Lançamento manual (quando houver tela)

- `POST`, `PUT` e `DELETE /api/transacoes`, com origem `MANUAL` e as mesmas validações e isolamento.

### 6.6 Fechamento da integração com o front

- Todas as telas conferidas com `VITE_API_MOCK=false`. Todo erro de parse do Zod é uma diferença de contrato.
- Atualizar o `src/mocks/README.md` e o `docs/TAREFAS.md` com o que mudou.
- Remover dos mocks o que deixar de ser usado (`TEMPO_PROCESSAMENTO_MS`, `rascunhoDeExemplo`).

---

## Decisões em aberto

| # | Decisão | Sugestão | Afeta |
|---|---|---|---|
| 2 | Provedor de IA | OpenAI (transcrição e saída estruturada no mesmo provedor) | Fase 5 |
| 7 | Foto e PDF | Depois do áudio | Fase 5 |

## Decisões tomadas

| # | Decisão | Resultado | Onde |
|---|---|---|---|
| 9 | Um compose só | O da raiz, com `api` e `web` no profile `completo`. Esta branch manteve o `fontes/backend/compose.yaml` para a API, o worker e o Postgres 17. | Este PR |

### Decisão 9: um compose só

**Problema.** O compose da raiz e o de `fontes/backend` definiam o `db` de jeito diferente: porta 5433 contra 5432, volumes diferentes, bind em `127.0.0.1` contra todas as interfaces. O `spring-boot-docker-compose` ainda subia o do backend sozinho, mesmo com o banco da raiz no ar, e a API podia acabar num segundo banco, vazio. A Fase 5 vai mexer no compose para criar o `worker`, e duas pessoas editando dois arquivos duplicados é o conflito que queremos evitar.

**Opções avaliadas:**

- **A. Manter os dois, com regras.** Barato, mas a duplicação continua: duas portas, dois volumes, dois bancos e uma regra de "suba um por vez" que só funciona se todo mundo lembrar. Descartada.
- **B. Só o compose do backend, ampliado** com `web` e as variáveis da raiz. Tem quatro problemas: o backend passaria a construir o front (`build: ../frontend`); o `spring-boot:run` subiria também `api` e `web`, e a API em container disputaria a 8082 com a local; o comando completo deixaria de ser na raiz; e o compose do backend tinha uma configuração mais fraca (banco em todas as interfaces, senha sem exigência, `container_name` fixo), que teria de ser corrigida no mesmo PR. Descartada.
- **C. Só o compose da raiz** (escolhida): já tem o contexto do front e a configuração mais segura, e os profiles resolvem o `spring-boot:run`.

**O que a C mudou:**

- `docker-compose.yaml`: `api` e `web` ganharam `profiles: [completo]`.
- `fontes/backend/compose.yaml`: a main removeu; esta branch manteve, com o serviço `worker` e `postgres:17-alpine`.
- `application-dev.properties`: `spring.docker.compose.file=../../docker-compose.yaml`.
- `pom.xml`: o `spring-boot:run` ativa o perfil `dev` (só ele; o jar não muda).
- `application.properties`: também importa o `.env` da raiz.
- Documentação: README, `AGENTS.md`, `.env.example` do backend e as skills que citavam `compose.yaml`.

**Pendências que continuam:** alinhar o Postgres ao 17 do `ARCHITECTURE.md` (o compose usa o 16) e o compose de produção, na Fase 6.

## Ordem e dependências

```
Pessoa A:  auth ──► Início/Despesas/Relatórios ──► Orçamento
              │
              ▼ (destrava VITE_API_MOCK=false)
Pessoa B:  Fase 5 (backend, em paralelo) ──► voz no front ──► IA real ──► Fase 6
```

O fluxo de voz no front depende só do PR de auth. As demais telas da Pessoa A e a Fase 5 da Pessoa B não dependem uma da outra.
