<h1><center>Expensa 💵</center></h1>
<p>Plataforma de gestão financeira pessoal que dispensa planilhas e formulários.
Para registrar um gasto, basta contar o que aconteceu, do jeito que você falaria com um amigo:
"Comi um hambúrguer de 40 reais no McDonald's". Uma inteligência artificial interpreta a frase,
identifica o valor, a data, o local e a categoria (neste caso, Alimentação) e lança tudo
automaticamente na plataforma.</p>


<h3>Como funciona</h3>
<p>O usuário pode registrar seus gastos de quatro formas:</p>
<ul>
  <li><b>Voz:</b> fala o gasto pelo microfone e a IA transcreve e categoriza.</li>
  <li><b>Texto:</b> escreve livremente, sem campos para preencher.</li>
  <li><b>Fotos e prints:</b> envia a foto de um cupom fiscal ou o print de um comprovante de PIX, e a IA lê e extrai as informações.</li>
  <li><b>WhatsApp:</b> conversa com o assistente do Expensa no próprio WhatsApp, por áudio ou texto, e os gastos vão direto para a conta, sem precisar abrir o app.</li>
</ul>

<p>Tudo o que é registrado aparece em um painel com saldo, entradas e saídas, gráficos por categoria
e a evolução dos gastos ao longo do tempo. Assim o usuário vê com clareza para onde o dinheiro
está indo.</p>


## Como rodar

O jeito mais rápido é o Docker, que sobe banco, API e app juntos. Para desenvolver, rode a API e o app separados (seções 2 e 3).

### Pré-requisitos

| Para | Precisa de |
|---|---|
| Rodar tudo com Docker | Docker com Compose |
| Desenvolver a API | Java 25 e Docker (banco e testes) |
| Desenvolver o app | Node 26.14+ e pnpm 12.26 |

### 1. Tudo com Docker (recomendado)

Na raiz do repositório:

```bash
cp .env.exemple .env          # depois troque POSTGRES_PASSWORD no .env
docker compose up -d --build  # banco, API e app
```

| Endereço | O que é |
|---|---|
| http://localhost:8080 | App |
| http://localhost:8082/api | API (para Postman e curl) |
| localhost:5433 | Banco (PostgreSQL) |

```bash
docker compose logs -f api   # acompanhar os logs da API
docker compose down          # parar
docker compose down -v       # parar e apagar o banco
```

Mudou o código? Rode `docker compose up -d --build` de novo.

O app fala com a API pelo próprio Nginx (`/api`, mesma origem), como o cookie de sessão e o CSRF exigem. Se o compose do backend (`fontes/backend/compose.yaml`) estiver rodando, pare-o antes: os dois usam a porta 8082.

### 2. API em desenvolvimento (`fontes/backend`)

```bash
cd fontes/backend
cp .env.example .env     # troque POSTGRES_PASSWORD
./mvnw spring-boot:run   # sobe o Postgres pelo compose.yaml do backend e a API na 8082
./mvnw test              # testes (sobem um Postgres próprio pelo Testcontainers)
```

Sem Java 25 na máquina, rode os testes num container (dentro de `fontes/backend`):

```bash
docker run --rm -v "$PWD":/app -w /app -v "$HOME/.m2":/root/.m2 -v /var/run/docker.sock:/var/run/docker.sock --add-host=host.docker.internal:host-gateway -e TESTCONTAINERS_HOST_OVERRIDE=host.docker.internal maven:3.9-eclipse-temurin-25 mvn -B -ntp test
```

### 3. App em desenvolvimento (`fontes/frontend`)

```bash
cd fontes/frontend
pnpm install
pnpm dev                 # http://localhost:5173, com a API simulada (MSW)
```

Para usar a API de verdade, crie `fontes/frontend/.env.local` com:

```
VITE_API_MOCK=false
BACKEND_PROXY_TARGET=http://localhost:8082
```

| Comando | O que faz |
|---|---|
| `pnpm dev` | App em modo de desenvolvimento |
| `pnpm build` | Build de produção (`dist/`) |
| `pnpm preview` | Serve o build, com o service worker |
| `pnpm lint` | ESLint |
| `pnpm test` | Testes unitários (Vitest) |
| `pnpm test:e2e` | Testes de ponta a ponta (Playwright), sempre com a API simulada |

### Variáveis de ambiente

Os arquivos de exemplo vão para o git; as cópias com os valores (`.env`, `.env.local`) não. Nunca commite senha real.

**Raiz (`.env`, a partir de `.env.exemple`)**, usado pelo `docker-compose.yaml`:

| Variável | Padrão | Para que serve |
|---|---|---|
| `POSTGRES_DB` | `expensa` | Nome do banco |
| `POSTGRES_USER` | `expensa` | Usuário do banco |
| `POSTGRES_PASSWORD` | obrigatória | Senha do banco |
| `POSTGRES_PORT` | `5433` | Porta do banco no seu computador |
| `API_PORT` | `8082` | Porta da API no seu computador |
| `WEB_PORT` | `8080` | Porta do app no seu computador |
| `COOKIE_SEGURO` | `false` | Cookie de sessão só por HTTPS. `true` em produção |
| `CSRF_ATIVO` | `true` | Proteção CSRF. `false` só para testar a API à mão, na sua máquina |
| `VITE_BACKEND_BASE_URL` | vazio | Base da API no build do app. Deixe vazio: o Nginx repassa `/api` |

**API (`fontes/backend/.env`, a partir de `.env.example`)**, usado pelo `./mvnw spring-boot:run`: `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_PORT` (padrão `5432`), `SERVER_PORT` (padrão `8082`), `COOKIE_SEGURO` e `CSRF_ATIVO`, com o mesmo sentido da tabela acima.

**App (`fontes/frontend/.env.local`, a partir de `.env.exemple`)**, usado pelo `pnpm dev`:

| Variável | Padrão | Para que serve |
|---|---|---|
| `VITE_API_MOCK` | `true` | `false` para falar com a API de verdade em vez do MSW |
| `BACKEND_PROXY_TARGET` | `http://localhost:8082` | Para onde o `pnpm dev` manda `/api` |
| `VITE_BACKEND_BASE_URL` | vazio | Deixe vazio: a API precisa estar na mesma origem do app |

## Como usar

1. Abra o app (http://localhost:8080) e crie uma conta em **Criar conta**.
2. Toque em **Falar despesa** (no menu ou no Início) e diga o gasto, por exemplo: "Gastei 42 e 90 no mercado no Pix". A IA ainda não está ligada: por enquanto, todo áudio vira o mesmo rascunho de exemplo (R$ 42,90, Mercado, Pix).
3. Revise o rascunho e toque em **Confirmar despesa**. O gasto aparece em **Início** e em **Despesas**.
4. Em **Orçamento**, defina a meta do mês e os limites por categoria.
5. Em **Relatórios**, veja os gastos por dia e por categoria.

O microfone só funciona em `localhost` ou HTTPS. Para testar no celular, use um túnel HTTPS (ver `docs/TAREFAS.md`).

### Testar a API no Postman ou no curl

1. `GET /api/me`: responde 401 e grava o cookie `XSRF-TOKEN`.
2. Em todo `POST`, `PUT` e `DELETE`, mande o valor desse cookie no header `X-XSRF-TOKEN`. Ele muda a cada login e logout.
3. `POST /api/auth/cadastro` ou `/api/auth/login` com JSON. O cookie `SESSION` mantém você logado.

Para não lidar com o token na sua máquina, use `CSRF_ATIVO=false` e suba a API de novo. A lista de rotas está em `fontes/frontend/src/mocks/README.md`.

