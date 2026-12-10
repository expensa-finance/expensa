---
name: verificar-pr
description: Verifica uma PR do Expensa localmente, sem ler arquivo por arquivo, e diz se dá para aprovar. Use quando o usuário pedir para verificar, validar ou revisar uma PR (por número), ou perguntar se pode aprovar PRs abertas.
---

# Verificar PR

Objetivo: dar ao revisor (que não precisa ser especialista) um veredito com evidência: **aprovar**, **aprovar depois de ajuste** ou **não aprovar**. Não é preciso ler todo o código; é preciso saber o que mudou, se roda e se algo perigoso entrou.

## Regras

- **Somente leitura e execução de testes.** Não commitar, não dar push, não aprovar, não mesclar e não comentar na PR sem o usuário pedir.
- Faça o checkout em um `git worktree` em `$SCRATCH` ou deixe a árvore atual limpa antes (`git status`); não perca trabalho do usuário. Se houver mudanças locais, use o worktree.
- Relate o que **não** foi verificado. Nunca diga "passou" sem ter rodado o comando.
- Os hooks do repositório valem: não leia `.env*` nem `*.pen`.

## Passo a passo

### 1. Triagem (sem baixar nada)

```bash
gh pr view N --json title,headRefName,baseRefName,mergeable,mergeStateStatus,changedFiles,additions,deletions,statusCheckRollup
gh pr diff N --name-only
```

- Classifique pelo escopo: **dependência** (só `package.json`, lockfile, `pom.xml`, `Dockerfile`, workflows), **testes**, **docs**, **tela**, **backend/auth/upload** ou **config/CI**.
- Compare os checks da PR com os da `main` (`gh run list --branch main --limit 5`). Falha idêntica na `main` não é culpa da PR, mas bloqueia a aprovação até a `main` ficar verde.
- Se o CI da PR for mais antigo que a `main` atual (ou `mergeable` for `UNKNOWN`/`CONFLICTING`), o verde não vale: peça atualização com a `main` e rode localmente.

### 2. Rodar localmente

Teste o que realmente entraria: a **`main` atual com a PR mesclada**, e não só a branch da PR (que pode estar atrás da `main`). O merge é local, descartável e nunca vai para o remoto.

```bash
git fetch origin main <headRefName>
git worktree add --detach "$SCRATCH/pr-N" origin/main
cd "$SCRATCH/pr-N" && git merge --no-commit --no-ff origin/<headRefName>
```

- Conflito no merge já é um veredito: **APROVAR APÓS AJUSTE** (atualizar a PR com a `main`).
- Ao terminar, remova o worktree: `git worktree remove --force "$SCRATCH/pr-N"`.
- Falhou algo? Rode o mesmo comando na `main` pura (worktree em `origin/main`, sem o merge) para saber se a falha é da PR ou já existia. Cite as duas execuções no relatório.

Frontend (`fontes/frontend`, `pnpm install --frozen-lockfile` antes):

```bash
pnpm lint && pnpm test && pnpm build && pnpm test:e2e
```

- `pnpm test` só existe depois da PR do Vitest; se faltar o script, registre como "não aplicável".
- Para ganhar tempo em PR de dependência ou de tela pequena: `pnpm test:e2e --project=web` primeiro; matriz completa se algo falhar ou se a PR mexer em navegação, PWA ou layout.
- Falha de E2E: abra o `error-context.md` em `test-results/` (traz o snapshot da página) e diga qual teste, qual passo e a causa provável. Rode de novo uma vez para separar teste instável de falha real. Marque como hipótese o que não foi confirmado.

Backend (`fontes/backend`): `./mvnw -B verify` (precisa de Java 25 e de Docker, porque os testes usam Testcontainers).

- **Sem Java local** (confira com `java -version`): rode `docker build --no-cache --progress=plain -t verificar-pr-N:local fontes/backend`. O `Dockerfile` executa `mvn package -DskipTests`, incluindo a fase `prepare-package` (geração de docs). Procure no log `BUILD SUCCESS` e o plugin que a PR muda (ex.: `asciidoctor:3.2.0:process-asciidoc`). Esse build **não** roda os testes: declare no relatório que o `verify` não foi rodado e cite o resultado do CI.
- **PR que mexe na versão do JDK ou da imagem de build** (`Dockerfile`, `java.version`): confira o bytecode gerado. Faça `docker build --target build`, extraia o jar com `jar xf` e leia o byte 7 de uma `.class` (`od -An -j7 -N1 -tu1`): 69 = Java 25, 71 = Java 27. Tem de bater com o runtime da imagem final (`eclipse-temurin:25-jre`); senão a aplicação quebra ao subir.
- Docker só vale como verificação extra quando a PR mexer no `Dockerfile` ou no `docker-compose.yaml`; para as demais, o `verify` basta.
- Apague as imagens `verificar-pr-*` ao terminar (`docker rmi -f`).

### 3. Revisão automatizada do diff

Rode em paralelo, conforme o escopo:

- agente `revisor-de-seguranca`: sempre que tocar backend, auth, upload, IA, config ou workflow;
- agente `revisor-de-padroes`: sempre que tocar `fontes/frontend/src`;
- skill `code-review` com o número da PR: para bugs de lógica em PRs de código.

Para PR de **dependência**, em vez disso: leia o diff do manifesto e verifique (a) salto de versão major, (b) peer dependency incompatível (ex.: plugin de lint que não suporta a nova versão do TypeScript), (c) o lockfile só mudou o que o manifesto pede.

### 4. Checklist de risco (marque o que se aplica)

- [ ] Muda comportamento de login, sessão, CSRF ou isolamento por `usuario_id` (o id nunca vem do cliente)?
- [ ] Novo endpoint, DTO ou migration sem validação ou sem teste?
- [ ] Segredo, `.env` real ou `VITE_*` sensível no diff?
- [ ] Teste removido, pulado (`skip`), com timeout ou `retries` aumentado só para passar?
- [ ] Mistura renomeação com mudança de lógica (contra a regra de PR pequeno)?
- [ ] Arquivo ou pasta fora do kebab-case, tela em subpasta de `src/pages`, texto fora de pt-BR?
- [ ] A descrição da PR bate com o diff? (Mudança fora do que foi descrito é sinal de alerta.)

### 5. Relatório final

Responda neste formato, em português, curto:

```
PR #N — <título>
Veredito: APROVAR | APROVAR APÓS AJUSTE | NÃO APROVAR
Escopo: <tipo> · <arquivos> · +X −Y
Checks do GitHub: <resumo, e se são mais antigos que a main>
Rodei localmente: lint ✓/✗ · unitários ✓/✗ · build ✓/✗ · e2e ✓/✗ · backend ✓/✗ (o que não rodei: ...)
Achados: <lista curta, do mais grave ao menos; severidade e arquivo:linha>
O que fazer antes de aprovar: <ações concretas, ou "nada">
```

Para várias PRs, entregue uma tabela com um veredito por linha e, abaixo, o detalhe só das que não são "aprovar".

## Critérios de veredito

- **APROVAR**: checks verdes e atuais (ou reproduzidos localmente), nenhum item do checklist marcado de forma grave, `main` verde.
- **APROVAR APÓS AJUSTE**: o conteúdo é bom, mas depende de algo externo (atualizar com a `main`, `main` vermelha por outro motivo, ajuste pequeno).
- **NÃO APROVAR**: falha causada pela própria PR, risco de segurança, regressão, teste enfraquecido ou dependência incompatível.
