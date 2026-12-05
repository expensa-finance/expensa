# Expensa: arquitetura

A arquitetura segue a ideia do professor: um servidor só, Docker Compose, fila no banco, worker separado e IA para entender o que o usuário mandou. O usuário conversa pelo **nosso frontend**, um chat web em React. Não há WhatsApp nem Evolution API.

O Expensa é um **SaaS multi-tenant**: várias contas (uma família, um casal, uma pequena empresa) usam a mesma aplicação e o mesmo banco, e cada conta só enxerga os próprios dados. A seção 5 explica como isso funciona.

Os diagramas usam [Mermaid](https://mermaid.js.org/). GitHub, GitLab, VS Code e IntelliJ desenham os diagramas direto do `.md`.

## Stack

| Camada | Tecnologia |
|---|---|
| Frontend | React + Vite (PWA), MediaRecorder para áudio, câmera para foto de recibo |
| Backend | Java 25, Spring Boot 4.2, monólito modular |
| Segurança | Spring Security, sessão com cookie, CSRF, RBAC em tabelas próprias, bcrypt |
| Persistência | PostgreSQL 17, Spring Data JPA, Flyway |
| Multi-tenant | Banco e schema compartilhados, coluna `tenant_id` em toda tabela de negócio, `@TenantId` do Hibernate, Row Level Security no Postgres |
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
        TEN["tenant<br/>TenantContext"]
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
    SEG -- "tenant do usuário logado" --> TEN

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
    API->>DB: Salva mensagem e enfileira job com tenantId (JobRunr)
    API-->>FE: 202 Accepted { id }
    W->>DB: Pega o job da fila e abre o TenantContext do tenantId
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
    TENANT ||--o{ USUARIO : possui
    TENANT ||--o{ CATEGORIA : possui
    TENANT ||--o{ MENSAGEM : possui
    TENANT ||--o{ TRANSACAO : possui
    ROLE ||--o{ USUARIO : define
    USUARIO ||--o{ MENSAGEM : envia
    USUARIO ||--o{ TRANSACAO : registra
    CATEGORIA ||--o{ TRANSACAO : classifica
    MENSAGEM |o--o| TRANSACAO : origina

    TENANT {
        uuid id PK
        string nome
        string plano "FREE ou PRO"
        string status "ATIVO ou SUSPENSO"
        timestamptz criado_em
    }
    ROLE {
        bigint id PK
        string nome "ADMIN ou USUARIO"
    }
    USUARIO {
        bigint id PK
        uuid tenant_id FK
        bigint role_id FK
        string email UK "único na plataforma"
        string senha_hash
        int tentativas_falhas
        timestamptz bloqueado_ate
    }
    CATEGORIA {
        bigint id PK
        uuid tenant_id FK
        string nome "único por tenant"
    }
    MENSAGEM {
        bigint id PK
        uuid tenant_id FK
        bigint usuario_id FK
        string tipo "TEXTO, AUDIO, FOTO ou PDF"
        string status "PROCESSANDO, RASCUNHO, CONFIRMADA, ERRO"
        timestamptz criado_em
    }
    TRANSACAO {
        bigint id PK
        uuid tenant_id FK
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
  - `ADMIN`: dono da conta. Convida e remove usuários, gerencia categorias e vê os lançamentos de todo o tenant.
  - `USUARIO`: registra e vê os próprios lançamentos.
- Toda consulta filtra por `tenant_id` (automático, ver seção 5) e, para a role `USUARIO`, também por `usuario_id`. Isso impede que alguém acesse dados de outra conta ou de outro membro (IDOR).

## 5. Multi-tenant

### Estratégia: banco compartilhado com `tenant_id`

Existem três formas comuns de separar tenants:

| Estratégia | Isolamento | Custo e operação | Uso no Expensa |
|---|---|---|---|
| Um banco por tenant | Máximo | Alto: N bancos, N migrações | Não |
| Um schema por tenant | Alto | Médio: Flyway roda N vezes | Não |
| **Tabelas compartilhadas com `tenant_id`** | Garantido pela aplicação e pelo RLS | Baixo: um banco, uma migração | **Sim** |

A terceira opção cabe numa EC2 t3.small, escala para milhares de contas pequenas e é a mais comum em SaaS desse porte.

### Como o tenant é resolvido

```mermaid
flowchart LR
    REQ["Requisição<br/>cookie de sessão"] --> SEC["Spring Security<br/>autentica o usuário"]
    SEC --> CTX["TenantContext<br/>tenant_id do usuário"]
    CTX --> HIB["Hibernate @TenantId<br/>filtra e preenche tenant_id"]
    CTX --> RLS["SET LOCAL app.tenant_id<br/>no início da transação"]
    HIB --> PG[("PostgreSQL<br/>políticas RLS")]
    RLS --> PG

    JOB["Job JobRunr<br/>parâmetro tenantId"] --> CTX
```

1. **O `tenant_id` vem sempre do usuário logado.** Nunca vem de header, URL ou corpo da requisição, porque o cliente poderia trocar o valor.
2. Um filtro depois da autenticação guarda o tenant num `TenantContext` (um `ScopedValue` do Java 25 ou um `ThreadLocal`) e o limpa no fim da requisição.
3. **Hibernate `@TenantId`.** As entidades de negócio marcam o campo `tenantId` com `@TenantId`. Um `CurrentTenantIdentifierResolver` lê o `TenantContext`, e o Hibernate passa a acrescentar `where tenant_id = ?` em toda consulta e a preencher o campo em todo insert. Ninguém precisa lembrar de filtrar no repositório.
4. **Row Level Security no Postgres, como segunda barreira.** Mesmo que alguém escreva uma query nativa sem filtro, o banco bloqueia:

   ```sql
   ALTER TABLE transacao ENABLE ROW LEVEL SECURITY;
   ALTER TABLE transacao FORCE ROW LEVEL SECURITY;

   CREATE POLICY isolamento_tenant ON transacao
       USING (tenant_id = current_setting('app.tenant_id')::uuid)
       WITH CHECK (tenant_id = current_setting('app.tenant_id')::uuid);
   ```

   A aplicação conecta com um usuário do Postgres que **não** é dono das tabelas. No início de cada transação ela roda `SET LOCAL app.tenant_id = '<uuid>'`. O `SET LOCAL` vale só para aquela transação, o que é seguro com o pool do HikariCP.
5. **Worker.** O job do JobRunr recebe o `tenantId` como parâmetro. O worker abre o `TenantContext` com esse valor antes de processar e o fecha no fim.

### Regras no banco

- `tenant_id uuid not null` com FK para `tenant` em `usuario`, `categoria`, `mensagem` e `transacao`. As tabelas `tenant` e `role` são globais.
- O UUID do tenant não é sequencial, então não dá para adivinhar o id de outra conta.
- Os índices começam pelo tenant: `(tenant_id, data)` em `transacao` e `(tenant_id, status)` em `mensagem`.
- As restrições de unicidade incluem o tenant: `unique (tenant_id, nome)` em `categoria`. A exceção é `usuario.email`, que é único na plataforma para que o login só precise do e-mail.
- As migrações Flyway rodam uma vez só, para todos os tenants.

### Cadastro de uma nova conta (onboarding)

1. A pessoa se cadastra no React.
2. A API cria o `tenant`, o primeiro `usuario` com role `ADMIN` e as categorias padrão desse tenant, tudo numa transação.
3. O `ADMIN` convida outros membros, que entram no mesmo tenant com role `USUARIO`.

### Testes de isolamento

- Um teste de integração com Testcontainers cria dois tenants, grava dados nos dois e verifica que o tenant A não lê, não altera e não apaga nada do tenant B, tanto pela API quanto por query nativa (para validar o RLS).
- Um teste que tenta `GET /api/transacoes/{id}` com o id de outro tenant precisa receber `404`.
