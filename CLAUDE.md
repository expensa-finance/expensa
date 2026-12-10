# Expensa: regras gerais do repositório

Monorepo com `fontes/frontend` (React 19 + Vite + Tailwind 4) e `fontes/backend` (Spring Boot 4, Java 25, PostgreSQL). Arquitetura em [ARCHITECTURE.md](ARCHITECTURE.md), tarefas em [docs/TAREFAS.md](docs/TAREFAS.md).

Regras detalhadas do frontend: [fontes/frontend/CLAUDE.md](fontes/frontend/CLAUDE.md).

## Regras que valem para tudo

- **Nomes de arquivo e pasta em kebab-case** (exceto README.md, CLAUDE.md, Dockerfile e classes Java).
- Telas direto em `fontes/frontend/src/pages/`, sem subpasta que repita o nome do arquivo.
- Interface em português do Brasil.
- Nunca versionar segredo nem `.env` real.
- O `usuario_id` vem sempre da sessão, nunca do cliente.
- O arquivo `expensa_project.pen` é criptografado: só acesse pelo MCP do Pencil.
- Branches `feat/<id>-<slug>`; PRs pequenos e sem mudar lógica junto com renomeações.

## Skills (`.claude/skills/`)

| Skill | Quando usar |
|---|---|
| `padroes-de-codigo` | Criar, renomear ou revisar arquivos; migrar nomes fora do kebab-case |
| `seguranca-auth-sessao` | Login, sessão, CSRF, guardas, isolamento entre usuários |
| `seguranca-backend-spring` | Controllers, DTOs, entidades, migrations, configuração Spring |
| `seguranca-upload-ia` | Upload de áudio/foto/PDF, worker e Spring AI |
| `seguranca-secrets-env` | Variáveis de ambiente, segredos, antes de commitar |
| `verificar-pr` | Verificar uma PR localmente (lint, testes, build, revisão) e dizer se dá para aprovar |

## Agentes (`.claude/agents/`)

- `revisor-de-padroes`: revisão de nomenclatura, estrutura e estilo (somente leitura).
- `revisor-de-seguranca`: revisão de segurança do diff (somente leitura).
- `implementador-de-telas`: implementa telas a partir do Figma ou Pencil.
- `aprovador-de-prs`: valida PRs abertas com a skill `verificar-pr`, atualiza com a `main` quando seguro e **aprova** no GitHub. Nunca faz merge. Permissões exigidas em `.claude/settings.json` (ver o agente).

## Hooks (`.claude/settings.json` e `.claude/hooks/`)

Rodam sozinhos antes de certas ações do Claude e bloqueiam as que violam as regras:

- `bloquear-nome-fora-do-padrao.py`: não deixa criar arquivo ou pasta fora do kebab-case em `fontes/frontend/src`, nem subpasta em `src/pages`. Só vale para arquivos novos.
- `bloquear-arquivos-sensiveis.py`: não deixa ler nem escrever `.env*` (exceto `.env.example` e `.env.exemple`) nem acessar `*.pen` fora do MCP do Pencil. No Bash a checagem é por texto do comando e serve para evitar acidentes, não é uma barreira de segurança completa.

Os hooks só valem para o Claude Code, não para o git. Para valer para todo o time, o ideal é repetir a regra de nomes no ESLint ou no CI.

## Comandos

- Frontend (`fontes/frontend`): `pnpm dev`, `pnpm lint`, `pnpm build`.
- Backend (`fontes/backend`): `./mvnw test`, `docker compose up`.
