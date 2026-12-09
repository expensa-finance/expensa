# Expensa: plano do backend

O que falta para o backend atender o front inteiro, em fases. Cada fase cabe em um ou dois PRs pequenos, numa branch `feature/<nome>`. A ordem segue as dependências e destrava primeiro as telas que só leem dados (Início, Despesas, Relatórios e Orçamento). O fluxo de voz fica por último, porque é o mais pesado.

Referências:

- Contrato da API: os schemas Zod em `fontes/frontend/src/schemas/` e a tabela de rotas em `fontes/frontend/src/mocks/README.md`. Os schemas validam cada resposta, então qualquer campo diferente vira erro de parse no front.
- Arquitetura e isolamento: `ARCHITECTURE.md`, seções 4 e 5.
- Regras de segurança: as skills em `.claude/skills/seguranca-*`.

## Onde estamos

Feito no PR #38:

- Migrations V1 a V5: `role`, `usuario`, `categoria` (com as 6 categorias padrão), `mensagem`, `rascunho`, `transacao` e `orcamento`.
- As entidades JPA de cada tabela, com as regras de dono (`podeSerUsadaPor`) e as transições de status da mensagem.
- Testes de mapeamento com Testcontainers (`MapeamentoTests`).

Ainda não existe nada disto: repositórios, serviços, controllers, DTOs, segurança, sessão, fila, worker e IA.

## Convenções para todas as fases

- **Sufixos das classes:** `XEntity`, `XController`, `XDto`, `XEnum`. Repositórios e serviços seguem como `XRepository` e `XService`.
- **Pacotes por módulo:** `usuario`, `categoria`, `mensagem`, `ingestao`, `transacao`, `orcamento`. O que é transversal fica em `comum` (erros, segurança, configuração).
- **De onde vem o usuário:** o `usuario_id` sai **sempre** da sessão, pelo `@AuthenticationPrincipal` no controller, e chega aos services como parâmetro explícito. Nunca vem do corpo, da URL ou de um header. Os repositórios das tabelas do cliente só têm métodos com `usuarioId`, como `findByIdAndUsuarioId`. Recurso de outro usuário devolve **404**, não 403.
- **DTOs:**
  - Usar `record`, com Bean Validation na entrada.
  - Nunca expor a entity no JSON.
  - Campo sem valor sai como `null`, nunca omitido, porque o Zod exige a chave. Por isso, nada de `@JsonInclude(NON_NULL)`.
- **Datas:** `dataHora` sai em ISO 8601 com fuso. Um `Instant` em UTC (`...Z`) é aceito pelo schema. Se o front precisar do fuso local, serializar como `OffsetDateTime` em `America/Sao_Paulo`.
- **Dinheiro:** `BigDecimal` com escala 2, que o Jackson serializa como número.
- **Mês:** recebido como `?mes=AAAA-MM`, convertido para `YearMonth` e com 400 se vier inválido.
- **Testes:** cada endpoint ganha pelo menos um teste de integração (MockMvc com Testcontainers) e um teste de isolamento entre dois usuários.
- **Commits:** sem segredo e sem `.env` real.

---

## Fase 0: base da API

Branch: `feature/base-api`

### 0.1 Dependências (`pom.xml`)

- `spring-boot-starter-validation`.
- `spring-session-jdbc`.
- `jobrunr-spring-boot-3-starter`, ou o starter compatível com o Boot 4. Conferir a versão antes de adicionar.
- Spring AI: o BOM e o starter do provedor escolhido. Pode esperar a Fase 5.
- Detecção de tipo de arquivo, para a Fase 4: `org.apache.tika:tika-core`. Também dá para ler os magic bytes à mão, porque são só três formatos.

### 0.2 Configuração

- **Porta:** a API está em `8082`, mas o proxy do Vite (`BACKEND_PROXY_TARGET`) usa `8080` por padrão. Escolher uma das duas e ajustar o outro lado.
- **Banco:** o fallback em `application.properties` (`expensa-api-db`, porta 5433) é diferente do `.env.example`. Deixar os dois iguais.
- **Logs de SQL:** `spring.jpa.show-sql=false` e `format_sql` só num perfil `dev`.
- **Erros:** `spring.mvc.problemdetails.enabled=true`, e não devolver stack trace nem mensagem de exceção nas respostas: `server.error.include-stacktrace=never` e `server.error.include-message=never`.
- **Limites de upload:** `spring.servlet.multipart.max-file-size` e `max-request-size`, com valores definidos na Fase 4 (sugestão: 5 MB).
- **Perfis:** criar `application-dev.properties` e `application-prod.properties`. Os perfis `api` e `worker` só entram na Fase 5.

### 0.3 Tratamento de erros (`comum/erro/`)

- `TratadorDeErrosController` (`@RestControllerAdvice`), devolvendo sempre `ProblemDetail` com `detail` em pt-BR:
  - `MethodArgumentNotValidException` e `ConstraintViolationException`: 400 com `erros: { campo: mensagem }`.
  - `RecursoNaoEncontradoException` (nova): 404 "Não encontrado." Serve também para o recurso de outro usuário.
  - `ConflitoException` (nova): 409, por exemplo para e-mail já cadastrado.
  - `RegraDeNegocioException` (nova): 400 ou 422, por exemplo para um rascunho que não está em `RASCUNHO`.
  - `IllegalArgumentException` vinda das entities, como a categoria de outro usuário: 400.
  - `HttpMessageNotReadableException` (JSON inválido): 400.
  - `MaxUploadSizeExceededException`: 413.
  - Qualquer outra exceção: 500 "Erro inesperado.", registrando o detalhe só no log.
- Teste: um controller de teste que lança cada exceção e confere o status e o corpo.

### 0.4 Como o usuário chega aos services

Não há um contexto próprio (`UsuarioContext`, `ThreadLocal` ou `ScopedValue`): o Spring Security já guarda o usuário logado no `SecurityContextHolder`, preenchido a partir da sessão.

- **No controller:** o usuário vem por `@AuthenticationPrincipal UsuarioAutenticado usuario`. A classe `UsuarioAutenticado` (`comum/seguranca/`) é criada na Fase 1.
- **Nos services:** recebem `Long usuarioId` como **primeiro parâmetro**, de forma explícita, e o repassam aos repositórios. Nenhum service lê o `SecurityContextHolder` por conta própria.
- **No worker (Fase 5):** o job recebe o `usuarioId` como parâmetro e chama os mesmos services, sem precisar do Spring Security.

```java
@GetMapping("/{id}")
TransacaoDto buscar(@PathVariable Long id, @AuthenticationPrincipal UsuarioAutenticado usuario) {
    return transacaoService.buscar(usuario.id(), id);
}
```

A garantia de isolamento fica nos repositórios: as tabelas do cliente só têm métodos que recebem `usuarioId` (`findByIdAndUsuarioId`, `findAllByUsuarioIdAnd...`). Esquecer o filtro vira erro de compilação, não um bug silencioso.

**Pronto quando:** o build passa, existe o teste do tratador de erros e as configurações estão alinhadas com o front.

---

## Fase 1: autenticação e sessão

Branch: `feature/auth-sessao`. Skill: `seguranca-auth-sessao`.

### 1.1 Migration V6: Spring Session

- `V6__cria-spring-session.sql`, copiando o `schema-postgresql.sql` do `spring-session-jdbc` (tabelas `spring_session` e `spring_session_attributes`).
- `spring.session.jdbc.initialize-schema=never`, porque quem cria as tabelas é o Flyway.
- Tempo de sessão: `server.servlet.session.timeout=2h` por padrão. Com `lembrar: true`, alongar o cookie e a sessão para 30 dias.
- Limpeza das sessões expiradas: já é feita pelo `spring-session-jdbc` (`cleanup-cron`).

### 1.2 Repositório e serviço de usuário

- `RoleRepository.findByNome(NomeRoleEnum)`.
- `UsuarioRepository`:
  - `findByEmail(String emailNormalizado)`, usando o `UsuarioEntity.normalizarEmail`;
  - `existsByEmail`.
- `UsuarioDetailsService` (`UserDetailsService`) devolvendo um `UsuarioAutenticado` com id, e-mail, hash, role e status:
  - `SUSPENSO` deixa a conta desabilitada;
  - `bloqueado_ate` no futuro deixa a conta bloqueada.

### 1.3 `SecurityFilterChain` (`comum/seguranca/SegurancaConfig`)

- **Rotas:**
  - `permitAll` para `POST /api/auth/login`, `POST /api/auth/cadastro` e `GET /api/me`. O `/api/me` devolve 401 por conta própria quando não há sessão, e precisa passar pelo filtro do CSRF para o cookie ser gravado.
  - `authenticated` para o resto de `/api/**`.
- **CSRF:** `csrf(c -> c.spa())`, com cookie `XSRF-TOKEN` (legível pelo JS) e header `X-XSRF-TOKEN`. O token precisa sair já na primeira resposta (`GET /api/me`). Para isso, um filtro força o carregamento do token, como mostra a documentação do Spring para SPA.
- **Respostas sem redirect:**
  - `authenticationEntryPoint`: 401 em ProblemDetail ("Faça login para continuar.").
  - `accessDeniedHandler`: 403 em ProblemDetail.
- **Desligados:** `formLogin`, `httpBasic` e `logout` padrão, porque os endpoints são próprios.
- **Cookie de sessão:** `HttpOnly`, `SameSite=Lax`, `Secure` em produção e nome `SESSION`.
- **Senhas:** `PasswordEncoderFactories.createDelegatingPasswordEncoder()`, que usa bcrypt.
- **Sessão no login:** `SessionFixation` com a troca do id da sessão no login (padrão do Spring) e um `SecurityContextRepository` para HTTP session (`HttpSessionSecurityContextRepository`), salvando o contexto à mão no controller de login.
- **Usuário logado:** `UsuarioAutenticado` implementa `UserDetails` (id, e-mail, hash, role, status) e é o principal da sessão; os controllers o recebem com `@AuthenticationPrincipal`. Ele vai serializado na sessão JDBC, então guarda só o necessário (nada de entity).
- **Admin:** `@EnableMethodSecurity`, para os `@PreAuthorize("hasRole('ADMIN')")` da Fase 6.

### 1.4 Endpoints (`usuario/AuthController`, `usuario/MeController`)

| Rota | Entrada | Saída | Regras |
|---|---|---|---|
| `POST /api/auth/cadastro` | `CadastroDto { nome (1..100), email (válido, ≤254), senha (8..72) }` | 201 `UsuarioDto` e sessão já aberta | E-mail normalizado; 409 "E-mail já cadastrado." (inclusive se a unique `uk_usuario_email` estourar numa corrida); role `USUARIO`, plano `FREE` |
| `POST /api/auth/login` | `LoginDto { email, senha, lembrar }` | 200 `UsuarioDto` | 401 "E-mail ou senha incorretos." (mensagem única); conta bloqueada também responde 401, com "Muitas tentativas. Tente de novo em X minutos." |
| `POST /api/auth/logout` | — | 204 | Invalida a sessão e apaga o cookie |
| `GET /api/me` | — | 200 `UsuarioDto` · 401 | Garante que o cookie CSRF foi gravado |

`UsuarioDto { id, nome, email, role, plano }`, igual ao `usuarioSchema`.

- **Senha:** o limite de 72 caracteres existe porque o bcrypt ignora o que passa disso. O front pede no mínimo 8.
- **O cadastro já entra logado:** o front espera um `Usuario` e redireciona para `/app`.

### 1.5 Bloqueio por tentativas

- Login errado faz `tentativas_falhas++`. Na 5ª, `bloqueado_ate = agora + 15 min` e o contador zera.
- Login certo zera `tentativas_falhas` e `bloqueado_ate`.
- Para o tempo de resposta não revelar se o e-mail existe, conferir a senha contra um hash falso quando o usuário não existir.
- Métodos novos em `UsuarioEntity`: `registrarFalha(Instant agora)`, `registrarSucesso()` e `estaBloqueado(Instant agora)`. Usar um `Clock` injetado, para testar.

### 1.6 Testes

- O cadastro cria o usuário, devolve 201 e abre a sessão. O mesmo e-mail com outra caixa devolve 409.
- Login certo devolve 200 e o `/me` funciona com o cookie. Senha errada devolve 401.
- 5 erros bloqueiam a conta, e a senha certa continua recusada até `bloqueado_ate`.
- `POST` sem o header CSRF devolve 403. `GET /api/me` grava o `XSRF-TOKEN`.
- Depois do logout, o `/me` devolve 401.
- Usuário `SUSPENSO` não consegue entrar.

**Pronto quando:** o front faz login, cadastro e logout de verdade, com `VITE_API_MOCK=false`.

---

## Fase 2: categorias e transações (leitura)

Branch: `feature/categorias-e-transacoes`.

### 2.1 Categorias

- `CategoriaRepository`:
  - `@Query` com as padrão e as do usuário: `where c.usuarioId is null or c.usuarioId = :usuarioId order by c.usuarioId nulls first, c.id`;
  - `findUsavel(Long id, Long usuarioId)`, que devolve a categoria só se for padrão ou do usuário. Será usado no orçamento e na confirmação do rascunho.
- `CategoriaDto { id, nome, padrao }`.
- `GET /api/categorias` responde 200 com a lista.
- Criar e renomear categorias próprias: o front ainda não tem tela, então fica para depois. A tabela já suporta.

### 2.2 Transações

- `TransacaoRepository`:
  - `findByIdAndUsuarioId`;
  - lista do mês: `usuarioId`, `dataHora` entre o início e o fim do mês (no fuso `America/Sao_Paulo`), `categoriaId` opcional e ordem `dataHora desc, id desc`;
  - busca opcional pela `descricao`, sem diferenciar maiúsculas nem acento, ou pelo valor. Duas opções: (a) a extensão `unaccent`, criada por migration (`V7__habilita-unaccent.sql`, que pede permissão de superusuário na criação); (b) uma coluna `descricao_busca` normalizada em Java no `@PrePersist`. A (b) não depende de extensão e é a mais simples.
  - para evitar N+1, buscar `categoria` e `mensagem` com `join fetch` ou com um `@EntityGraph`.
- `TransacaoDto { id, tipo, valor, descricao, categoria: { id, nome }, formaPagamento, conta, dataHora, origem, duracaoAudioSegundos }`. O `duracaoAudioSegundos` vem da mensagem, e é `null` sem mensagem ou fora de `AUDIO`.
- **`GET /api/transacoes?mes=AAAA-MM&categoriaId=&busca=`:**
  - sem `mes`, usar o mês atual;
  - `busca` com no máximo 100 caracteres.
- **`GET /api/transacoes/{id}`:** 200, ou 404 quando o lançamento não existe ou é de outro usuário.
- Criar, editar e apagar lançamento manual: o front não tem tela ainda. Fica anotado para a Fase 6, porque a entity e a migration já aceitam `MANUAL`.

### 2.3 Testes

- A ordem e o filtro por mês, incluindo a virada do mês no fuso de São Paulo.
- O filtro por categoria e a busca com e sem acento.
- **Isolamento:** o usuário A não vê as transações do B na lista, e `GET /api/transacoes/{id do B}` devolve 404.
- O JSON tem todas as chaves, inclusive as nulas.

**Pronto quando:** Início, Despesas e Relatórios funcionam com a API real.

---

## Fase 3: orçamento

Branch: `feature/orcamento`.

### 3.1 Migration: metas por categoria

O front (A5) aceita limite por categoria **sem** meta global, e a V5 exige `orcamento.limite not null`. Proposta (`V8__metas-por-categoria.sql`, ou o próximo número livre):

```sql
alter table orcamento alter column limite drop not null;

create table orcamento_categoria (
    id           bigint generated always as identity primary key,
    usuario_id   bigint not null references usuario (id),
    mes          date not null check (extract(day from mes) = 1),
    categoria_id bigint not null references categoria (id),
    limite       numeric(12,2) not null check (limite > 0),
    criado_em    timestamptz not null default now(),
    atualizado_em timestamptz not null default now(),
    constraint uk_orcamento_categoria unique (usuario_id, mes, categoria_id)
);
create index ix_orcamento_categoria_usuario_mes on orcamento_categoria (usuario_id, mes);
```

- A tabela fica independente de `orcamento`, então não precisa existir uma linha de meta global.
- Linha em `orcamento` com `limite` nulo não faz sentido: na prática, apagar a linha em vez de gravar nulo. Também dá para manter o `not null` e só apagar. Decidir no PR.
- A categoria de outro usuário é barrada em Java, com o `podeSerUsadaPor`, como já acontece em `TransacaoEntity`.

### 3.2 Entity, repositório e serviço

- `OrcamentoCategoriaEntity` (`usuarioId`, `mes` com `MesConverter`, `@ManyToOne categoria`, `limite`), com `setLimite` validando que é positivo.
- Repositórios:
  - `OrcamentoRepository.findByUsuarioIdAndMes`;
  - `OrcamentoCategoriaRepository.findAllByUsuarioIdAndMes`, `deleteAllByUsuarioIdAndMes`.
- `OrcamentoService.salvar(YearMonth mes, SalvarOrcamentoDto dto)` em uma transação:
  1. validar que não há `categoriaId` repetido;
  2. carregar cada categoria com `findUsavel`, e devolver 400 com `erros` se alguma não for usável;
  3. criar, atualizar ou apagar a meta global, conforme `limite` venha preenchido ou nulo;
  4. apagar as metas por categoria do mês e inserir as novas (substituição completa).

### 3.3 Endpoints (`orcamento/OrcamentoController`)

| Rota | Entrada | Saída |
|---|---|---|
| `GET /api/orcamento?mes=AAAA-MM` | — | 200 `OrcamentoDto { mes, limite, categorias: [{ categoriaId, limite }] }`; sem metas, `limite: null` e `categorias: []` |
| `PUT /api/orcamento?mes=AAAA-MM` | `SalvarOrcamentoDto { limite (nulo ou >0, ≤ 9999999999.99, 2 casas), categorias: [{ categoriaId, limite }] }` | 200 `OrcamentoDto` · 400 |

- `categorias` sai sempre, mesmo vazia.
- O mês não herda as metas do mês anterior. O "Copiar de" é feito pelo front.

### 3.4 Testes

- O GET de um mês sem metas.
- O PUT com meta global e categorias, seguido do GET.
- O PUT com `limite: null` remove a meta global e mantém as categorias.
- Categoria de outro usuário e categoria repetida devolvem 400.
- Isolamento: o A não vê as metas do B no mesmo mês.

**Pronto quando:** a tela Orçamento e a barra de limite do Início funcionam com a API real.

---

## Fase 4: mensagens e rascunhos (API, sem IA)

Branch: `feature/mensagens`. Skill: `seguranca-upload-ia`.

### 4.1 Onde guardar o arquivo (decidir antes)

- **Opção A, recomendada agora:** uma tabela `anexo` com `bytea`.
  - Colunas: `id`, `usuario_id`, `mensagem_id` unique, `mime_type`, `tamanho_bytes`, `conteudo bytea`, `criado_em`, mais a FK composta `(mensagem_id, usuario_id)`.
  - Simples e já protegida pelo isolamento, porque fica tudo no Postgres.
- **Opção B, depois:** S3, guardando só a chave no banco. Melhor para volume, mas pede mais infraestrutura.
- **Limpeza:** apagar o anexo depois que a mensagem vira `CONFIRMADA` ou `ERRO`, ou depois de N dias. Assim o banco não cresce com áudio.

### 4.2 Migration

- `V9__cria-anexo.sql` (ou o próximo número), com a tabela da opção escolhida.
- Tabelas do JobRunr: o JobRunr cria as próprias tabelas por padrão. Duas opções: (a) desligar a criação automática (`org.jobrunr.database.skip-create=true`) e versionar os scripts dele numa migration; (b) deixar o JobRunr criar. A (a) combina melhor com `ddl-auto=validate` e o Flyway.

### 4.3 `POST /api/mensagens`

- **Áudio:** `multipart/form-data` com:
  - `audio`, o arquivo, com nome fixo `gravacao`;
  - `mimeType`, informativo;
  - `duracaoSegundos`, informativo, de 0 a 60.
- **Texto:** `application/json` com `{ texto }`, de 1 a 2000 caracteres.
- **Validação do áudio:**
  - Tipo detectado pelo conteúdo, sem confiar no `Content-Type`: webm (`1A 45 DF A3`), mp4 (`ftyp` no byte 4) e ogg (`OggS`). Qualquer outro tipo devolve 415 "Formato de áudio não suportado."
  - Arquivo vazio devolve 400. Acima de 5 MB devolve 413.
  - Duração: o cliente manda `duracaoSegundos`, mas o servidor não confia. O limite real é o tamanho, e o worker pode medir a duração depois.
- **Rate limit por usuário:**
  - Por exemplo, 10 mensagens por minuto e 200 por dia no plano FREE. Acima disso, 429 "Muitos envios. Tente de novo em instantes."
  - Implementação simples: contar no banco as mensagens do usuário nos últimos 60 s (já há índice por `usuario_id`). Bucket4j fica como alternativa.
- **Fluxo:** criar a `MensagemEntity` (`deAudio` ou `deTexto`) e o anexo, depois enfileirar o job com `(mensagemId, usuarioId)` e responder 202 com `MensagemDto` em `PROCESSANDO`.
- O job só é enfileirado depois do commit, com `@TransactionalEventListener(AFTER_COMMIT)`. Senão, o worker pode buscar uma mensagem que ainda não existe.

### 4.4 `GET /api/mensagens/{id}`

- `findByIdAndUsuarioId`. Recurso de outro usuário devolve 404.
- `MensagemDto { id, tipo, status, rascunho, erro }`.
- `RascunhoDto { id, transcricao, valor, descricao, categoria: { id, nome } | null, formaPagamento, conta, dataHora, confianca, duracaoAudioSegundos }`. O `rascunho` só vem quando o status é `RASCUNHO`, e é `null` nos demais.

### 4.5 Rascunhos

- `RascunhoRepository`:
  - `findByIdAndUsuarioId`;
  - `findByMensagemIdAndUsuarioId`.
- **`POST /api/rascunhos/{id}/confirmar`:**
  - Entrada: `ConfirmarRascunhoDto { valor (>0, 2 casas), descricao (1..140), categoriaId, formaPagamento?, conta? (≤60), dataHora }`.
  - Validar tudo de novo no servidor. A categoria precisa ser usável (`findUsavel`).
  - A mensagem precisa estar em `RASCUNHO`. Senão, 409 "Este rascunho já foi confirmado ou descartado."
  - Criar a `TransacaoEntity` (tipo `DESPESA`, origem derivada da mensagem), marcar a mensagem com `marcarConfirmada()`, apagar o rascunho e o anexo e responder 201 com `TransacaoDto`.
  - Confirmar duas vezes não pode criar duas transações: a unique `transacao.mensagem_id` já garante isso, e o 409 trata o erro.
- **`DELETE /api/rascunhos/{id}`:** apaga o rascunho, a mensagem e o anexo, e responde 204. Recurso de outro usuário devolve 404. Decidir no PR se a mensagem é apagada ou se ganha um status `DESCARTADA`, que pediria uma migration nova no CHECK.

### 4.6 Processador provisório

- Interface `ProcessadorDeMensagem` com o método `RascunhoEntity processar(MensagemEntity, Anexo)`.
- `ProcessadorFalso` (perfil `dev` ou propriedade `expensa.ia.fake=true`): espera ~2 s e preenche um rascunho de exemplo. Assim o front integra o fluxo de voz antes da IA.
- O job do JobRunr chama o processador, grava o rascunho e marca a mensagem com `marcarRascunho()`. Em caso de falha, `marcarErro("Não consegui entender o áudio.")`.

### 4.7 Jobs recorrentes

- **Expirar rascunhos:** mensagens em `RASCUNHO` há mais de 7 dias são apagadas junto com o rascunho e o anexo.
- **Mensagens presas:** mensagens em `PROCESSANDO` há mais de 10 minutos viram `ERRO`.

### 4.8 Testes

- Upload de webm, mp4 e ogg válidos devolve 202. Um PNG renomeado para `.webm` devolve 415. Arquivo grande devolve 413.
- O rate limit devolve 429.
- O fluxo completo: enviar, consultar até `RASCUNHO`, confirmar e achar a transação em `GET /api/transacoes`.
- Confirmar duas vezes devolve 409. Confirmar com categoria de outro usuário devolve 400.
- **Isolamento:** `GET /mensagens/{id do B}`, `POST /rascunhos/{id do B}/confirmar` e `DELETE /rascunhos/{id do B}` devolvem 404.

**Pronto quando:** o fluxo de voz do front funciona de ponta a ponta com o processador provisório.

---

## Fase 5: worker e IA

Branch: `feature/worker-ia`. Skills: `seguranca-upload-ia` e `seguranca-secrets-env`.

### 5.1 Perfis `api` e `worker`

- A mesma imagem, com dois perfis:
  - `api`: `org.jobrunr.background-job-server.enabled=false` e `org.jobrunr.dashboard.enabled=false`;
  - `worker`: `background-job-server.enabled=true`, sem servidor web (`spring.main.web-application-type=none`) ou com porta interna só para health check.
- O `compose.yaml` ganha o serviço `worker`, com a mesma imagem e `SPRING_PROFILES_ACTIVE=worker`.

### 5.2 Contexto no worker

- O job recebe `usuarioId` e `mensagemId` como parâmetros, gravados pela API ao enfileirar, e repassa o `usuarioId` aos services, do mesmo jeito que os controllers fazem.
- Ele carrega a mensagem com `findByIdAndUsuarioId` e nunca com `findById` sozinho.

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
- **Foto e PDF:** ficam fora por ora, porque o front só manda áudio e texto. A estrutura (`deFoto` e `dePdf`) já existe.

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
- No `compose.yaml`, os serviços `api`, `worker` e `db`, com o banco sem porta exposta em produção.
- Actuator só com `health`, protegido ou numa porta interna.
- O usuário do Postgres da aplicação não deve ser dono das tabelas. Isso é pré-requisito para o RLS.

### 6.2 CI

- Um workflow que roda `./mvnw -B verify` com Testcontainers (Docker disponível no runner) em todo PR que toca `fontes/backend/**`.

### 6.3 Segurança extra (opcional)

- **RLS no Postgres:** policies `isolamento_usuario` em `mensagem`, `rascunho`, `transacao`, `orcamento` e `orcamento_categoria`, com `SET LOCAL app.usuario_id` no início de cada transação. Como não há contexto próprio, o id viria do `SecurityContextHolder` na API e do parâmetro do job no worker; avaliar o custo antes de adotar.
- **Cabeçalhos de segurança:** CSP, `X-Content-Type-Options`, `Referrer-Policy`. O Spring Security já manda a maioria.
- Revisão com o agente `revisor-de-seguranca` antes de cada PR.

### 6.4 Área do ADMIN (quando houver tela)

- Endpoints sob `/api/admin/**` com `@PreAuthorize("hasRole('ADMIN')")`: listar usuários (sem os lançamentos), suspender e reativar, mudar o plano e ver métricas de uso.
- Criar o primeiro admin por migration ou comando, nunca por endpoint aberto.

### 6.5 Lançamento manual (quando houver tela)

- `POST`, `PUT` e `DELETE /api/transacoes`, com origem `MANUAL` e as mesmas validações e isolamento.

### 6.6 Integração final com o front

- `VITE_API_MOCK=false` e conferir cada tela contra a API real. Todo erro de parse do Zod é uma diferença de contrato.
- Atualizar o `src/mocks/README.md` e o `docs/TAREFAS.md` com o que mudou.
- Remover dos mocks o que deixar de ser usado (`TEMPO_PROCESSAMENTO_MS`, `rascunhoDeExemplo`).

---

## Decisões em aberto

| # | Decisão | Sugestão | Afeta |
|---|---|---|---|
| 1 | Onde guardar o áudio | `bytea` agora, S3 depois | Fase 4 |
| 2 | Provedor de IA | OpenAI (transcrição e saída estruturada no mesmo provedor) | Fase 5 |
| 3 | Formato das metas por categoria | Tabela `orcamento_categoria` separada | Fase 3 |
| 4 | Porta da API (8082 ou 8080) | Igualar com o proxy do Vite | Fase 0 |
| 5 | Busca sem acento | Coluna normalizada (`descricao_busca`) | Fase 2 |
| 6 | Descartar rascunho: apagar ou status `DESCARTADA` | Apagar | Fase 4 |
| 7 | Foto e PDF | Depois do áudio | Fase 5 |
| 8 | Tabelas do JobRunr pelo Flyway ou pelo próprio JobRunr | Flyway | Fase 4 |

## Ordem e dependências

```
Fase 0 ──► Fase 1 ──► Fase 2 ──► Fase 3
                         │
                         └──► Fase 4 ──► Fase 5 ──► Fase 6
```

As Fases 2 e 3 podem andar em paralelo depois da Fase 1. A Fase 4 usa o `findUsavel` de categoria, criado na Fase 2.
