# Expensa: arquitetura

A arquitetura segue a ideia do professor: um servidor só, Docker Compose, fila no banco, worker separado e IA para entender o que o usuário mandou. O usuário conversa pelo **nosso frontend**, um chat web em React. Não há WhatsApp nem Evolution API.

O Expensa é um **SaaS de finanças pessoais**: cada pessoa assina e usa a própria conta. Todos os usuários compartilham a mesma aplicação e o mesmo banco, e cada um só enxerga os próprios dados. Não há contas compartilhadas (família ou empresa), então o próprio usuário é a unidade de isolamento. A seção 5 explica como isso funciona.

Os diagramas usam [Mermaid](https://mermaid.js.org/). GitHub, GitLab, VS Code e IntelliJ desenham os diagramas direto do `.md`.

## Stack

| Camada | Tecnologia |
|---|---|
| Frontend | React + Vite (PWA), MediaRecorder para áudio, câmera para foto de recibo |
| Backend | Java 25, Spring Boot 4.2, monólito modular |
| Segurança | Spring Security, sessão com cookie, CSRF, RBAC em tabelas próprias, bcrypt |
| Persistência | PostgreSQL 17, Spring Data JPA, Flyway |
| Isolamento de dados | Banco compartilhado, coluna `usuario_id` em toda tabela do cliente, filtro pelo usuário logado em toda consulta, Row Level Security no Postgres (opcional) |
| Fila | JobRunr, com a fila guardada no próprio Postgres |
| IA | Spring AI com OpenAI ou Gemini (transcrição, extração de gasto, leitura de foto) |
| PDF | Apache PDFBox |
| Infra | AWS EC2 t3.small, Docker Compose, Nginx + Let's Encrypt, Elastic IP, Terraform |
| CI/CD | GitHub Actions, Testcontainers, JaCoCo, SonarCloud, Trivy, ECR, deploy via SSM com OIDC |

## 1. Arquitetura lógica

```mermaid
flowchart TB
    U["Usuário<br/>(navegador ou celular)"]

    subgraph FE["Frontend: React + Vite PWA"]
        CHAT["Chat<br/>texto, áudio, foto, PDF"]
        DASH["Painel<br/>saldo, resumo, extrato, categorias"]
        LOGIN["Login"]
    end

    subgraph API["Spring Boot 4.2 (perfil api)"]
        MSG["mensagem<br/>recebe e enfileira"]
        SEG["seguranca<br/>Spring Security + RBAC"]
        ING["ingestao<br/>rascunhos"]
        TRX["transacao"]
        CAT["categoria"]
        REL["relatorio"]
    end

    DB[("PostgreSQL<br/>dados + sessões")]
    Q[["Fila JobRunr<br/>(tabelas no Postgres)"]]

    subgraph WK["Spring Boot 4.2 (perfil worker)"]
        JOB["Processa texto, áudio,<br/>foto e PDF"]
    end

    IA["Spring AI<br/>OpenAI ou Gemini"]

    U --> FE
    FE -- "HTTPS, cookie de sessão + CSRF" --> API

    CHAT -.-> MSG
    DASH -.-> REL
    DASH -.-> TRX
    LOGIN -.-> SEG

    MSG --> Q
    Q --> JOB
    JOB --> IA
    JOB -- "grava rascunho" --> ING
    ING -- "confirmado" --> TRX
    TRX --> DB
    CAT --> DB
    REL --> DB
    SEG --> DB
    ING --> DB
```

**Como ler:** o chat serve para **registrar** gastos. Tudo o que o usuário manda nele (texto, áudio, foto ou PDF) vira um job na fila. O worker chama a IA e grava um **rascunho**, que o usuário confirma antes de virar lançamento. Para **consultar** saldo, resumo, extrato e categorias, o usuário usa as telas do painel, que leem direto do banco, sem IA.

## 2. Implantação na AWS

```mermaid
flowchart TB
    DEV["Desenvolvedor"] -- "push / PR" --> GH["GitHub Actions<br/>testes, Sonar, Trivy"]
    GH -- "imagem Docker" --> ECR[("Amazon ECR")]
    GH -- "deploy via SSM (OIDC)" --> EC2

    USER["Usuário"] -- "HTTPS 443" --> EIP["Elastic IP<br/>+ DNS (DuckDNS / sslip.io)"]
    EIP --> NGINX

    subgraph EC2["EC2 t3.small: Docker Compose"]
        NGINX["nginx<br/>TLS Let's Encrypt<br/>serve o React estático"]
        APIc["api<br/>Spring Boot 4.2 / Java 25"]
        WKc["worker<br/>Spring Boot 4.2 / Java 25"]
        PG[("postgres 17<br/>volume no EBS")]

        NGINX -- "/api/*" --> APIc
        APIc --> PG
        WKc --> PG
    end

    ECR -. "docker pull" .-> EC2
    WKc -- "HTTPS" --> AI["OpenAI / Gemini"]
    PG -. "snapshot diário" .-> SNAP[("Snapshots EBS")]
```

- O Security Group abre só as portas 80 e 443. Não há porta 22: o acesso administrativo é pelo SSM.
- `api` e `worker` usam a **mesma imagem**. Muda só o perfil Spring (`org.jobrunr.background-job-server.enabled`).
- Toda a infraestrutura (EC2, SG, Elastic IP, ECR, papel IAM) é criada pelo Terraform.

## 3. O caminho de uma mensagem de áudio

```mermaid
sequenceDiagram
    autonumber
    actor U as Usuário
    participant FE as React (chat)
    participant API as api (Spring)
    participant DB as PostgreSQL
    participant W as worker
    participant IA as OpenAI / Gemini

    U->>FE: Grava o áudio
    FE->>API: POST /api/mensagens (multipart, cookie + CSRF)
    API->>DB: Salva mensagem e enfileira job com usuarioId (JobRunr)
    API-->>FE: 202 Accepted { id }
    W->>DB: Pega o job da fila e abre o contexto do usuarioId
    W->>IA: Transcreve e extrai o gasto (JSON)
    W->>DB: Valida e grava rascunho
    loop a cada 1–2 s
        FE->>API: GET /api/mensagens/{id}
        API-->>FE: status (processando / rascunho)
    end
    FE-->>U: Mostra rascunho com Confirmar, Editar e Cancelar
    U->>FE: Confirmar
    FE->>API: POST /api/rascunhos/{id}/confirmar
    API->>DB: Rascunho vira lançamento
```

O polling é a forma mais simples de entregar a resposta. Se sobrar tempo, dá para trocar por Server-Sent Events sem mexer no worker.

## 4. Segurança, RBAC e modelo de dados

```mermaid
erDiagram
    ROLE ||--o{ USUARIO : define
    USUARIO ||--o{ CATEGORIA : cria
    USUARIO ||--o{ MENSAGEM : envia
    USUARIO ||--o{ TRANSACAO : registra
    CATEGORIA ||--o{ TRANSACAO : classifica
    MENSAGEM |o--o| TRANSACAO : origina

    ROLE {
        bigint id PK
        string nome "ADMIN ou USUARIO"
    }
    USUARIO {
        bigint id PK
        bigint role_id FK
        string nome
        string email UK
        string senha_hash
        string plano "FREE ou PRO"
        string status "ATIVO ou SUSPENSO"
        int tentativas_falhas
        timestamptz bloqueado_ate
        timestamptz criado_em
    }
    CATEGORIA {
        bigint id PK
        bigint usuario_id FK "nulo = categoria padrão"
        string nome
    }
    MENSAGEM {
        bigint id PK
        bigint usuario_id FK
        string tipo "TEXTO, AUDIO, FOTO ou PDF"
        string status "PROCESSANDO, RASCUNHO, CONFIRMADA, ERRO"
        timestamptz criado_em
    }
    TRANSACAO {
        bigint id PK
        bigint usuario_id FK
        bigint categoria_id FK
        bigint mensagem_id FK "nulo se manual"
        string tipo "DESPESA ou RECEITA"
        numeric valor "numeric(12,2)"
        string descricao
        date data
        string origem "MANUAL, TEXTO, AUDIO, FOTO, PDF"
        timestamptz criado_em
        timestamptz atualizado_em
    }
```

- Login com sessão (Spring Session JDBC), senha com bcrypt via `DelegatingPasswordEncoder`.
- Bloqueio depois de 5 tentativas erradas.
- CSRF com `CookieCsrfTokenRepository`, que o React lê e devolve no header.
- Autorização por role: cada usuário tem uma `ROLE`, checada com `@PreAuthorize("hasRole('ADMIN')")`.
  - `USUARIO`: o cliente que assina o Expensa. Registra e consulta os próprios gastos.
  - `ADMIN`: a equipe do Expensa. Gerencia planos, suspende contas e vê métricas de uso, sem acessar os lançamentos dos clientes.
- Plano e status da assinatura ficam no próprio `usuario`.
- Categorias: as padrão (Alimentação, Transporte...) têm `usuario_id` nulo e valem para todos. O usuário pode criar as suas, que só ele vê.

## 5. Isolamento entre usuários

### Um banco, todos os usuários

Todos os usuários ficam nas mesmas tabelas. O que separa os dados é a coluna `usuario_id`:

```
transacao
id | usuario_id | descricao   | valor
1  | joao       | mercado     | 250.00
2  | ana        | hambúrguer  |  40.00
```

Quando a Ana faz login, toda consulta passa a ter `where usuario_id = 'ana'`. Ela vê a linha 2 e nunca a linha 1.

Um banco ou um schema por cliente só compensa quando há exigência legal de isolamento físico ou clientes muito grandes, o que não é o caso aqui. Se um dia surgir um plano família ou empresa, com várias pessoas na mesma conta, basta criar uma tabela `conta` e migrar.

### Como o isolamento é garantido

```mermaid
flowchart LR
    REQ["Requisição<br/>cookie de sessão"] --> SEC["Spring Security<br/>autentica o usuário"]
    SEC --> CTL["Controller<br/>@AuthenticationPrincipal"]
    CTL --> SVC["Serviços<br/>recebem usuarioId"]
    SVC --> REP["Repositórios<br/>findByIdAndUsuarioId"]
    SVC -. "opcional" .-> RLS["SET LOCAL app.usuario_id<br/>no início da transação"]
    REP --> PG[("PostgreSQL")]
    RLS -.-> PG

    JOB["Job JobRunr<br/>parâmetro usuarioId"] --> SVC
```

1. **O `usuario_id` vem sempre da sessão.** Nunca vem do corpo, da URL ou de um header, porque o cliente poderia trocar o valor e ler dados de outra pessoa (IDOR).
2. O Spring Security restaura o usuário da sessão no `SecurityContextHolder`. O controller recebe esse usuário com `@AuthenticationPrincipal` e passa o `usuarioId` aos serviços como parâmetro explícito. Não há um contexto próprio: os serviços nunca leem o usuário por conta própria.
3. **Filtro em toda consulta.** Os métodos de repositório sempre recebem o usuário logado, como `findByIdAndUsuarioId` e `findAllByUsuarioIdAndDataBetween`. Os serviços repassam o `usuarioId` que receberam e nunca chamam `findById` sozinho nas tabelas do cliente. Ao gravar, o serviço preenche o `usuario_id` com o mesmo valor.
4. **Worker.** O job do JobRunr recebe o `usuarioId` como parâmetro. O worker chama os mesmos serviços passando esse valor, como fazem os controllers.
5. **Row Level Security (opcional).** Uma segunda barreira no próprio Postgres, para o caso de alguém escrever SQL nativo sem filtro:

   ```sql
   ALTER TABLE transacao ENABLE ROW LEVEL SECURITY;
   ALTER TABLE transacao FORCE ROW LEVEL SECURITY;

   CREATE POLICY isolamento_usuario ON transacao
       USING (usuario_id = current_setting('app.usuario_id')::bigint)
       WITH CHECK (usuario_id = current_setting('app.usuario_id')::bigint);
   ```

   A aplicação conecta com um usuário do Postgres que não é dono das tabelas e roda `SET LOCAL app.usuario_id = <id>` no início de cada transação.

### Regras no banco

- `usuario_id bigint not null` com FK para `usuario` em `mensagem` e `transacao`. Em `categoria` a coluna aceita nulo, para as categorias padrão.
- Os índices começam pelo usuário: `(usuario_id, data)` em `transacao` e `(usuario_id, status)` em `mensagem`.
- Nome de categoria é único por usuário: `unique (usuario_id, nome)`.
- `usuario.email` é único na plataforma.

### Cadastro (onboarding)

1. A pessoa se cadastra no React.
2. A API cria o `usuario` com role `USUARIO` e plano `FREE`.
3. As categorias padrão já aparecem para ela, porque são globais.

### Testes de isolamento

- Um teste de integração com Testcontainers cria dois usuários, grava dados nos dois e verifica que o usuário A não lê, não altera e não apaga nada do usuário B.
- Um teste que tenta `GET /api/transacoes/{id}` com o id de uma transação de outro usuário precisa receber `404`.
