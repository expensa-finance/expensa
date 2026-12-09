# Pipeline de CI no GitHub Actions

**Approved**: 2026-12-08 - user: "Eu aprovo o plan.md da spec ci-pipeline e vc pode começar a implementar"
**Settled mid-build:** none
**Review:** sent at `8d5dd58`
**Fix pass:** done - o passo Gate do Semgrep usa `set --` do POSIX, e o workflow-lint reprova array de bash num run de job com container
**Break the plan:** round 1 - critical: 0, high: 5 - (H1) 4 de 5 colaboradores são admin e `enforce_admins` está desligado: o gate não prenderia ninguém → ruleset sem bypass (door 6) e Q10; (H2) aprovação não é invalidada por push novo e o PR controla o próprio `ci.yml` → ruleset com `dismiss_stale_reviews_on_push`, CODEOWNERS em `.github/` e `sha_pinning_required` no repositório (critérios 10, 26); (H3) `--error` do Semgrep reprova também INFO e `--baseline-commit` aborta em checkout raso → gate com `--severity ERROR --severity WARNING` separado do SARIF completo e `fetch-depth: 0` (critérios 11, 12); (H4) download do banco do Trivy sem cache nem mirror → cache diário e mirror de reserva (critério 27); (H5) `PUT` da proteção clássica apagaria a regra de 1 aprovação → ruleset novo, proteção clássica intocada (door 6, critério 10)

## Problem

Hoje nenhuma verificação automática roda num PR para `main`: o único bloqueio é 1 aprovação humana. Um PR pode entrar com teste do backend quebrado, erro de tipo no frontend (o `pnpm build` roda o `tsc` 7), dependência vulnerável, segredo commitado ou padrão inseguro de código, e ninguém fica sabendo até alguém rodar na própria máquina ou até o deploy. Quem paga é o time inteiro, que descobre a quebra depois, misturada com o trabalho de outra pessoa, e a avaliação do projeto, que pede CI com Sonar e Trivy (`ARCHITECTURE.md`, linha 22).

Evidência: não existe `.github/`; a proteção do `main` tem `required_status_checks: null` (lido via `gh api`, 2026-12-08); o secret scanning do GitHub está `disabled`; `fontes/backend/PLAN.md` §6.2 pede um workflow com `./mvnw -B verify` e Testcontainers.

Quando isto estiver pronto: todo PR para `main` mostra os checks de testes, build, Semgrep, Trivy e Sonar; um check bloqueante vermelho impede o merge; os achados aparecem na aba Security do GitHub e no SonarQube Cloud.

## Must never

| Must never | Mechanism | Criterion |
| --- | --- | --- |
| Um segredo do repositório (`SONAR_TOKEN`) ou um `GITHUB_TOKEN` com escrita chegar a código de um PR de fork ou a uma action comprometida | Gatilho só `pull_request`/`push`/`schedule` (nunca `pull_request_target` nem `workflow_run` com checkout do PR); `permissions` mínimas por job; actions pinadas por SHA (AD-001), exigido também pela configuração do repositório (`sha_pinning_required`), que o PR não altera; `persist-credentials: false`; `workflow-lint` (zizmor + actionlint) reprova o que fugir disso | 6, 7, 26 |
| Um PR enfraquecer o próprio workflow (tirar um job do `ci-ok`, engolir a saída de um scanner) depois de aprovado e entrar no `main` | Ruleset do `main` com `dismiss_stale_reviews_on_push` e `require_code_owner_review`; `.github/CODEOWNERS` exige aprovação de um dono para `/.github/` | 10, 26 |
| Um check vermelho deixar de bloquear porque quem faz o merge é admin | Ruleset sem ator de bypass (door 6, Q10) | 10 |
| A pipeline ficar verde sem ter verificado (scan que não rodou, scanner que não leu o lockfile, banco de vulnerabilidades que não baixou, falha engolida por `continue-on-error`) | Nenhum passo de gate usa `continue-on-error`; `ci-ok` falha se qualquer job bloqueante terminar `failure`/`cancelled`; versão do Trivy fixada numa que lê o lockfile de dois documentos do pnpm 12; sem banco de vulnerabilidades o `trivy` falha em vez de passar vazio | 5, 13, 27 |
| A mudança na proteção do `main` apagar a regra de 1 aprovação ou outra regra existente | Proteção clássica não é editada; as regras novas vão num ruleset separado, que se soma a ela; depois da mudança, a proteção clássica é relida e comparada | 10 |
| A pipeline publicar imagem, fazer deploy ou escrever em produção | Nenhum job tem `packages: write`, `id-token: write` nem `contents: write`; a imagem é construída só localmente no runner e nunca recebe `docker push`; `workflow-lint` reprova permissão de escrita no nível do workflow | 7, 16 |
| Quebrar o fluxo local de quem desenvolve (`./mvnw test`, `./mvnw package`, build do Dockerfile) | JaCoCo e Sonar entram no `pom.xml` sem exigir token nem rede; o Sonar só roda quando chamado explicitamente pelo workflow | 9 |

## External behavior

| Behavior relied on | Verified by | Evidence |
| --- | --- | --- |
| Segredos do repositório não são passados a workflows disparados por PR de fork, e o `GITHUB_TOKEN` desses PRs é só leitura | doc | https://docs.github.com/en/actions/security-for-github-actions/security-guides/using-secrets-in-github-actions |
| Workflows disparados pelo Dependabot não recebem os secrets de Actions (só os de Dependabot) | doc | https://docs.github.com/en/code-security/dependabot/troubleshooting-dependabot/troubleshooting-dependabot-on-github-actions |
| Upload de SARIF para code scanning é gratuito em repositório público; um upload substitui o anterior da mesma ferramenta e `category` | doc + production | repo `expensa-finance/expensa` é `PUBLIC` (`gh repo view`, 2026-12-08); https://docs.github.com/en/code-security/code-scanning/integrating-with-code-scanning/uploading-a-sarif-file-to-github |
| Tags do `trivy-action` < 0.35.0 e todas as do `setup-trivy` foram reescritas para malware em 2026-03-19; `v0.35.0` é release imutável; SHA posterior a 2025-04-09 é seguro | doc | GHSA-69fq-xp46-6x23 - https://github.com/aquasecurity/trivy/security/advisories/GHSA-69fq-xp46-6x23 |
| O `pnpm-lock.yaml` do frontend tem dois documentos YAML (formato do pnpm 12) e o Trivy 0.77.0 lê as dependências do segundo | sandbox | 2026-12-08: `grep '^---$'` acha as linhas 1 e 177; `trivy fs fontes/frontend/pnpm-lock.yaml --list-all-pkgs` (0.77.0, checksum conferido) listou 113 pacotes, com `react` e `axios`, sem `@pnpm/exe` |
| O Trivy exclui dependências de desenvolvimento do pnpm por padrão (`--include-dev-deps` para incluir) | doc | https://trivy.dev/docs/latest/coverage/language/nodejs/ |
| `trivy fs` no repositório hoje: 0 HIGH/CRITICAL no `pom.xml` (85 pacotes), 0 no lockfile (113), 0 segredos; Dockerfile com 1 LOW (DS-0026, sem `HEALTHCHECK`); `compose.yaml` não é analisado | sandbox | 2026-12-08, Trivy 0.77.0, `--scanners vuln,secret,misconfig` |
| A imagem base `eclipse-temurin:25-jre-alpine` (Alpine 3.24.4) tem 9 HIGH, todas com versão corrigida (busybox CVE-2026-140044; openssl/libssl3/libcrypto3 CVE-2026-107494 e CVE-2026-124709) | sandbox | 2026-12-08, `trivy image --image-src remote` |
| Exceções do Trivy em `.trivyignore.yaml` aceitam `statement` e `expired_at`; vencida a data, o achado volta a contar | doc | https://trivy.dev/docs/latest/configuration/filtering/ |
| Semgrep CE roda com `semgrep scan` sem conta nem token; `--baseline-commit` reporta só achados novos; `--error` sai com 1 quando há achado; `--metrics=off` desliga telemetria | doc | https://docs.semgrep.dev/cli-reference ; https://docs.semgrep.dev/deployment/oss-deployment |
| Semgrep hoje: 0 achados em 187 arquivos de `fontes/` com `p/default p/java p/typescript p/react` | sandbox | 2026-12-08, semgrep 1.188.0 |
| SonarQube Cloud Free: projetos públicos ilimitados; análise só da branch principal; análise de PR só quando o alvo é a principal; quality gate customizado indisponível | doc | https://docs.sonarsource.com/sonarqube-cloud/administering-sonarcloud/managing-subscription/subscription-plans |
| O quality gate padrão ("Sonar way") reprova código novo com cobertura < 80% | doc | https://docs.sonarsource.com/sonarqube-cloud/standards/managing-quality-gates/introduction-to-quality-gates/ |
| Análise via CI falha se a Automatic Analysis estiver ligada no projeto | doc | https://docs.sonarsource.com/sonarqube-cloud/analyzing-source-code/ci-based-analysis/overview-of-integrated-cis |
| Monorepo exige um projeto Sonar por projeto compilável, todos ligados ao mesmo repositório; projeto Maven usa o SonarScanner for Maven, não a `sonarqube-scan-action` | doc | https://docs.sonarsource.com/sonarqube-cloud/analyzing-source-code/monorepo-support ; https://github.com/SonarSource/sonarqube-scan-action |
| `sonar.qualitygate.wait=true` faz o scanner esperar o gate e sair com erro se ele reprovar | doc | https://docs.sonarsource.com/sonarqube-cloud/analyzing-source-code/ci-based-analysis/github-actions-for-sonarcloud |
| Runners `ubuntu-latest` do GitHub têm Docker, que o Testcontainers usa | doc | https://github.com/actions/runner-images |
| Proteção atual do `main`: 1 aprovação, `enforce_admins: false`, `dismiss_stale_reviews: false`, `require_last_push_approval: false`; 4 dos 5 colaboradores são `admin`; Actions com `allowed_actions: all`, `sha_pinning_required: false`; não há `CODEOWNERS` | production | 2026-12-08, `gh api` somente leitura (eu e a rodada de quebra) |
| Rulesets se somam à proteção clássica (vale a regra mais restritiva); são gratuitos em repositório público; sem ator de bypass, valem também para admins; a regra `pull_request` tem `dismiss_stale_reviews_on_push` e `require_code_owner_review` | doc | https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets |
| A política de Actions do repositório pode exigir pin por SHA completo e recusa a execução de action referenciada por tag | doc | https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-github-actions-settings-for-a-repository |
| O Trivy baixa o banco de vulnerabilidades (e o banco Java, para o `.jar` da imagem) de um registry de containers público a cada execução sem cache; sob limite de requisições a execução falha com `TOOMANYREQUESTS`; `--db-repository` e `--java-db-repository` aceitam mais de um repositório, tentados em ordem | doc | https://github.com/aquasecurity/trivy-action (seção de cache) ; https://trivy.dev/docs/latest/configuration/db/ |
| No Semgrep, `--error` sai com 1 em qualquer achado do resultado; `--severity` filtra o resultado (e o SARIF) pela severidade; `--baseline-commit` aborta se o commit não existir no checkout | doc | https://docs.semgrep.dev/cli-reference |
| Node 26.14.0 e pnpm 12.26.0 existem nos registros oficiais | sandbox | 2026-12-08: `nodejs.org/dist/index.json` lista `v26.14.0`; `registry.npmjs.org/pnpm` tem `12.26.0` |
| Dependabot faz version updates para pnpm 12 (ecossistema `npm`); alertas para lockfile de dois documentos foram corrigidos em 2026-11-03 | doc + vendor support | https://docs.github.com/en/code-security/reference/supply-chain-security/supported-ecosystems-and-repositories ; dependabot-core#15904, mantenedor do GitHub: "I've been able to get the dependency graph parsing issue fixed" |

## Shape

Reaproveita os comandos que o repositório já documenta (`./mvnw -B verify`, `pnpm lint`, `pnpm build`), a `TestcontainersConfiguration` existente e o `fontes/backend/Dockerfile`, sem duplicar build. As regras que mudam um resultado (o que bloqueia o merge) moram no próprio workflow e nos arquivos de configuração dos scanners; a prova de cada uma é um PR descartável que dispara a regra e o check fica vermelho, e o `workflow-lint` testa as regras de segurança do próprio workflow em todo PR.

1. PR para main (opened, synchronize, reopened), push em main ou agendamento semanal -> `.github/workflows/ci.yml` (door 1) - um workflow só, sem filtro de caminho, `concurrency` por ref
2. `backend` (new) - Java 25 Temurin, `./mvnw -B verify` em `fontes/backend` com Testcontainers e JaCoCo (door 4); publica `jacoco-backend` e `target/classes`
3. `frontend` (new) - Node 26.14 e pnpm pelo `packageManager`; `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm build`
4. `semgrep` (new) - container `semgrep/semgrep` fixado por digest; no PR, só achados novos contra a base; em `main` e no agendamento, scan completo; SARIF para code scanning
5. `trivy` (new) - Trivy 0.77.0: `fs` (vuln, secret, misconfig) no repositório e `image` na imagem do backend construída no runner e nunca publicada; SARIF e SBOM CycloneDX
6. `sonar` (new) - depois de `backend`; backend pelo SonarScanner for Maven com a cobertura do JaCoCo, frontend pela `sonarqube-scan-action`, para dois projetos no SonarQube Cloud (door 2); pulado sem `SONAR_TOKEN`
7. `workflow-lint` (new) - actionlint e zizmor sobre `.github/workflows/`
8. `ci-ok` (new) - `needs` de todos, `if: always()`; é o único check obrigatório no main (door 1 e door 6)
9. out: checks no PR; alertas em Security > Code scanning (categorias `semgrep`, `trivy-fs`, `trivy-image`); análise e decoração de PR no SonarQube Cloud; artefatos `jacoco-backend`, `sbom-backend-image`

```mermaid
flowchart LR
    T["1. ci.yml (door 1)"] --> B["2. backend (new)"]
    T --> F["3. frontend (new)"]
    T --> S["4. semgrep (new)"]
    T --> V["5. trivy (new)"]
    T --> W["7. workflow-lint (new)"]
    B --> Q["6. sonar (door 2)"]
    B --> OK["8. ci-ok (door 1)"]
    F --> OK
    S --> OK
    V --> OK
    W --> OK
    Q --> OK
    S -. SARIF .-> GH["9. Code scanning"]
    V -. SARIF .-> GH
    Q -. análise .-> SC["9. SonarQube Cloud"]
```

**Changes underneath**

| Front | What changes |
| --- | --- |
| domain | nada |
| stored data | nothing to migrate |
| readers | aba Security > Code scanning passa a receber alertas; SonarQube Cloud passa a decorar PRs; a proteção do `main` passa a exigir `ci-ok` além da aprovação |
| shared code | `fontes/backend/pom.xml` ganha `jacoco-maven-plugin` e propriedades `sonar.*` - quem chama: `./mvnw test`/`package` local (AGENTS.md), `fontes/backend/Dockerfile:8` (`mvn -B -ntp -DskipTests clean package`) |
| shared code | `fontes/backend/Dockerfile`, estágio final, ganha `apk upgrade --no-cache` (Q4) - quem chama: `fontes/backend/compose.yaml` (`build: .`) e o deploy futuro (PLAN §6.1) |

Data: none - a pipeline não lê nem grava o banco da aplicação; o Postgres dos testes é efêmero (Testcontainers).

States: none - nada aqui passa por estados; os resultados externos (alertas, análises) são substituídos a cada execução.

## Surface

None - nothing consumed outside. O nome do check `ci-ok` é um contrato com a proteção de branch e está em Landing.

## Landing

| One-way door | Literal shape | Alternative rejected |
| --- | --- | --- |
| 1. Nome do workflow e do check obrigatório | workflow `name: CI`, arquivo `.github/workflows/ci.yml`, job agregador `ci-ok`; só `ci-ok` entra em "required status checks" do `main` | Exigir cada job pelo nome: renomear ou dividir um job trava todos os merges, e job pulado por condição fica "pending" para sempre |
| 2. Projetos no SonarQube Cloud | organização `expensa-finance`; chaves `expensa-finance_expensa-backend` e `expensa-finance_expensa-frontend`; Automatic Analysis desligada nos dois | Um projeto só para o monorepo: o scanner Maven não analisa o frontend e a doc de monorepo pede um projeto por projeto compilável |
| 3. Pin de actions por SHA | `uses: owner/repo@<sha40> # vX.Y.Z` em toda action; Dependabot `github-actions` semanal (AD-001) | Tags (`@v4`): reescritas no ataque ao `trivy-action` de 2026-03 |
| 4. JaCoCo no build do backend | `jacoco-maven-plugin` com `prepare-agent` e `report` na fase `verify`; XML em `fontes/backend/target/site/jacoco/jacoco.xml` | Cobertura só dentro do job de CI (argumentos no comando): a cobertura local divergiria da do Sonar |
| 5. Política de bloqueio (vira AD-002 com a resposta da Q3) | Semgrep: achado novo `ERROR`/`WARNING` bloqueia; Trivy: `HIGH`/`CRITICAL` com correção bloqueia, sem correção só reporta; exceção só em `.trivyignore.yaml` com `statement` e `expired_at` em até 90 dias | Bloquear tudo, inclusive sem correção: trava o time por algo que ele não consegue resolver |
| 6. Regras do `main` num ruleset | ruleset de repositório `main-ci`, alvo `~DEFAULT_BRANCH`, `enforcement: active`, regras `required_status_checks` (`ci-ok`, origem GitHub Actions) e `pull_request` (`dismiss_stale_reviews_on_push: true`, `require_code_owner_review: true`, 1 aprovação), `bypass_actors: []` (Q10) | Editar a proteção clássica com `PUT .../branches/main/protection`: o endpoint substitui o objeto inteiro e um corpo incompleto apaga a regra de 1 aprovação |

- Nothing else in this change is hard to reverse

## Criteria

### S1: testes e build bloqueiam o merge (P1)

Um PR com teste quebrado ou build quebrado fica vermelho e não pode ser mergeado; o workflow já nasce com permissões mínimas e actions pinadas.

**Acceptance Criteria**

1. WHEN um PR para `main` é aberto, atualizado ou reaberto, ou há push em `main` THEN o workflow `CI` SHALL rodar os jobs `backend`, `frontend`, `workflow-lint` e `ci-ok`
2. IF `./mvnw -B verify` em `fontes/backend` sair com código diferente de 0 THEN o job `backend` SHALL falhar e o `ci-ok` SHALL falhar
   - suíte atual (`BackendApplicationTests`, `MapeamentoTests`, com Testcontainers) → verde; um teste com `assertThat(1).isEqualTo(2)` → `backend` e `ci-ok` vermelhos
3. WHEN o job `backend` termina, com sucesso ou falha, THEN SHALL publicar os relatórios do Surefire como artefato `surefire-backend`, e com sucesso SHALL publicar `fontes/backend/target/site/jacoco/jacoco.xml` como artefato `jacoco-backend`, ambos com retenção de 7 dias
4. IF `pnpm install --frozen-lockfile`, `pnpm lint` ou `pnpm build` em `fontes/frontend` sair com código diferente de 0 THEN o job `frontend` SHALL falhar
   - erro de tipo num `.tsx` → vermelho (o `build` roda o `tsc` 7); `package.json` com dependência fora do lockfile → vermelho
5. IF qualquer job em `needs` do `ci-ok` terminar `failure` ou `cancelled` THEN o `ci-ok` SHALL sair com código 1; `skipped` SHALL contar como aprovado
   - `backend` falhou → `ci-ok` vermelho; `sonar` pulado num PR de fork → `ci-ok` verde
6. IF um arquivo em `.github/workflows/` usar action de terceiro sem SHA de 40 caracteres, usar o gatilho `pull_request_target`, interpolar `${{ github.event.* }}` direto num `run:` ou tiver erro de sintaxe THEN o job `workflow-lint` SHALL falhar
   - `uses: actions/checkout@v6` → vermelho; `uses: actions/checkout@<sha40> # v6.x` → verde
7. The workflow `CI` SHALL declarar `permissions: contents: read` no topo; só os jobs que enviam SARIF SHALL ter `security-events: write`; nenhum job SHALL ter `contents: write`, `packages: write` nem `id-token: write`; todo `actions/checkout` SHALL usar `persist-credentials: false`
8. WHEN um novo push chega a um PR com execução em andamento THEN a execução anterior SHALL ser cancelada (`concurrency` por `github.ref`, `cancel-in-progress` só fora de `main`)
9. WHEN alguém roda `./mvnw test` ou `./mvnw package` localmente sem `SONAR_TOKEN`, ou o build do `fontes/backend/Dockerfile` (`-DskipTests`) THEN o comando SHALL terminar com sucesso como antes, sem chamar o SonarQube Cloud
10. WHEN o usuário der o go-ahead THEN o repositório SHALL ganhar o ruleset `main-ci` (door 6) exigindo o check `ci-ok`, com `dismiss_stale_reviews_on_push` e `require_code_owner_review`, e um PR com `ci-ok` vermelho SHALL ficar com o merge bloqueado, inclusive para admin (Q10); a proteção clássica SHALL continuar idêntica, conferida relendo-a antes e depois
    - PR com `backend` vermelho → botão de merge bloqueado; PR aprovado que recebe um push novo → volta a precisar de aprovação; `required_approving_review_count` relido depois → 1

### S2: Semgrep barra padrão inseguro novo (P1)

Um PR que introduz um padrão inseguro fica vermelho; o resultado aparece na aba Security.

**Acceptance Criteria**

11. WHEN um PR para `main` roda THEN o job `semgrep`, num container `semgrep/semgrep` fixado por digest e com checkout `fetch-depth: 0`, SHALL rodar o gate `semgrep scan --config p/default --config p/java --config p/typescript --config p/react --metrics=off --severity ERROR --severity WARNING --error --baseline-commit <SHA da base do PR>` e SHALL falhar só com achado novo `ERROR` ou `WARNING`
    - PR que adiciona `Runtime.getRuntime().exec(entrada)` num controller → vermelho; achado que já existia na base → não reprova o PR; achado `INFO` novo → não reprova
12. WHEN o job `semgrep` roda (PR, push em `main` ou agendamento) THEN SHALL gerar, numa segunda execução sem `--error` e com todas as severidades, o SARIF enviado para code scanning com `category: semgrep`; em push em `main` e no agendamento, o gate do critério 11 SHALL rodar sem `--baseline-commit` (scan completo) e falhar com qualquer `ERROR` ou `WARNING` (hoje são 0)
    - achado `INFO` → aparece na aba Security e o job fica verde

### S3: Trivy barra dependência vulnerável, segredo e imagem vulnerável (P1)

Um PR que traz dependência ou imagem com vulnerabilidade corrigível, ou um segredo, fica vermelho; a imagem do backend ganha um SBOM.

**Acceptance Criteria**

13. The job `trivy` SHALL usar o Trivy `0.77.0` (versão que leu as 113 dependências de produção do lockfile de dois documentos no spike), por uma action pinada por SHA posterior a 2025-04-09 ou pelo binário com checksum conferido
14. IF `trivy fs` no repositório (pulando `node_modules`, `target` e `*.pen`) encontrar vulnerabilidade `HIGH` ou `CRITICAL` com versão corrigida no `pom.xml` ou nas dependências de produção do `fontes/frontend/pnpm-lock.yaml`, ou misconfiguração `HIGH`/`CRITICAL` no Dockerfile, THEN o job `trivy` SHALL falhar; sem versão corrigida SHALL só reportar
    - dependência de produção com CVE HIGH e correção → vermelho; CVE HIGH sem correção → listado, verde; o DS-0026 LOW de hoje → listado, verde
15. IF `trivy fs` encontrar um segredo de severidade `HIGH` ou `CRITICAL` em arquivo do repositório THEN o job `trivy` SHALL falhar
    - uma chave `AKIA...` de AWS commitada num `.properties` → vermelho
16. WHEN o job `trivy` roda THEN SHALL construir `fontes/backend/Dockerfile` com a tag `expensa-backend:ci-${{ github.sha }}`, SHALL escanear essa imagem com a mesma regra do critério 14 e SHALL NOT publicar a imagem em registry nenhum
    - hoje a base tem 9 HIGH com correção → com o `apk upgrade --no-cache` no estágio final (Q4), verde
17. WHEN o job `trivy` termina THEN SHALL enviar o SARIF do fs e da imagem para code scanning (`category: trivy-fs` e `trivy-image`) e SHALL publicar o SBOM CycloneDX da imagem como artefato `sbom-backend-image` com retenção de 30 dias
18. IF um achado só puder ser aceito THEN ele SHALL entrar no arquivo novo .trivyignore.yaml, na raiz, com `statement` (motivo) e `expired_at` no máximo 90 dias à frente; vencida a data, o achado SHALL voltar a reprovar
    - entrada com `expired_at` no passado → vermelho de novo
27. WHEN o job `trivy` roda THEN SHALL restaurar o banco de vulnerabilidades e o banco Java de um cache com chave do dia (UTC), baixá-los só em cache vazio, com `ghcr.io/aquasecurity/trivy-db` seguido de `public.ecr.aws/aquasecurity/trivy-db` (e o equivalente para `trivy-java-db`) como repositórios em ordem; IF os dois repositórios falharem THEN o `trivy` SHALL falhar com a mensagem do download, nunca passar sem banco
    - segundo PR do dia → usa o cache, sem download; `ghcr.io` responde `TOOMANYREQUESTS` → baixa do ECR Public e passa

### S4: Sonar analisa backend e frontend (P1)

Cada PR para `main` e cada push em `main` geram análise no SonarQube Cloud, com cobertura do backend.

**Acceptance Criteria**

19. WHERE o secret `SONAR_TOKEN` está disponível, WHEN `backend` termina com sucesso THEN o job `sonar` SHALL analisar `fontes/backend` com o SonarScanner for Maven no projeto `expensa-finance_expensa-backend`, lendo `jacoco.xml`, e `fontes/frontend` com a `sonarqube-scan-action` no projeto `expensa-finance_expensa-frontend`
20. IF `SONAR_TOKEN` estiver vazio (PR de fork, PR do Dependabot) THEN o job `sonar` SHALL ser pulado com um aviso no resumo da execução e o `ci-ok` SHALL NOT falhar por isso
21. WHILE o quality gate estiver em modo informativo (Q2), o job `sonar` SHALL rodar com `sonar.qualitygate.wait=false` e SHALL falhar só se a análise não for enviada (token inválido, Automatic Analysis ligada, serviço fora)
22. WHEN um PR para `main` é analisado THEN o SonarQube Cloud SHALL decorar o PR com o resultado do quality gate dos dois projetos

### S5: manutenção e proteção do repositório (P2)

As dependências e as próprias actions se atualizam sozinhas, e segredo não chega ao repositório.

**Acceptance Criteria**

23. The arquivo novo .github/dependabot.yml SHALL abrir PRs semanais para `maven` em `/fontes/backend`, `npm` em `/fontes/frontend`, `docker` em `/fontes/backend` e `github-actions` em `/`, agrupando minor e patch num PR por ecossistema, com no máximo 5 PRs abertos por ecossistema
24. WHEN o usuário der o go-ahead THEN o repositório SHALL ter secret scanning e push protection ligados, e um push com uma chave de provedor conhecido SHALL ser recusado pelo GitHub
25. WHEN o agendamento semanal dispara (segunda, 06:00 UTC) THEN o `CI` SHALL rodar em `main` como num push, para pegar CVE nova em dependência que não mudou
26. WHEN o usuário der o go-ahead THEN a política de Actions do repositório SHALL ter `sha_pinning_required: true`, e o arquivo novo .github/CODEOWNERS SHALL nomear os donos de `/.github/` (Q10)
    - um PR que troca um SHA por `@v6` no workflow → o GitHub recusa rodar a action, independentemente do `workflow-lint`

## Out of scope

| Excluded | Why |
| --- | --- |
| Deploy, push para ECR, OIDC com AWS, Terraform | Fase 6 do `fontes/backend/PLAN.md`; a pipeline de CI não escreve em produção (Must never) |
| Imagem Docker e Nginx do frontend | Não existem ainda; quando existirem, entram no `trivy` com a mesma regra do critério 16 |
| Testes do frontend (Vitest) | Tarefa B6 do `docs/TAREFAS.md`; quando o script `test` existir, a B6 adiciona o passo no job `frontend` (Q6) |
| DAST (OWASP ZAP) | Não há ambiente publicado para atacar |
| CodeQL | Sobrepõe o Semgrep em Java e TypeScript; não marcado na Q5 |
| `dependency-review-action` | Sobrepõe o `trivy fs` nas dependências |
| Filtro de caminho (`paths:`) | Com o check agregador, rodar tudo custa poucos minutos e evita check "pending" que nunca roda |
| Dependências de desenvolvimento do frontend no Trivy | Só rodam no build e na máquina de quem desenvolve; o padrão do Trivy as exclui |
| `compose.yaml` com `postgres:16-alpine` enquanto a arquitetura fixa a 17 | Divergência de configuração, não de CI; fica para a Fase 6 |

## Assumptions

| Assumption | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Q1 Qual Sonar | SonarQube Cloud (organização `expensa-finance`) | Respondido; gratuito para repositório público, sem servidor | y |
| Q2 O quality gate do Sonar bloqueia o merge? | Informativo agora; bloqueante quando a B6 e os testes do PLAN existirem (AD-003) | Respondido | y |
| Q3 O que bloqueia no Semgrep e no Trivy | Semgrep: achado novo `ERROR`/`WARNING`; Trivy: `HIGH`/`CRITICAL` com correção (AD-002) | Respondido | y |
| Q4 As 9 HIGH da imagem base no primeiro run | `apk upgrade --no-cache` no estágio final do Dockerfile | Respondido | y |
| Q5 Extras na pipeline | Entram: lint+build do frontend, JaCoCo, scan da imagem + SBOM, Dependabot, agendamento semanal, secret scanning; ruleset e lint do workflow entram pela Q11; CodeQL fica fora | Respondido | y |
| Q6 Testes do frontend agora | Ficam na B6 | Respondido | y |
| Q7 Ordem dos jobs | Em paralelo; o Sonar espera o backend por causa da cobertura | Respondido | y |
| Q8 Quem faz a configuração externa | Você cria a organização, os 2 projetos e o `SONAR_TOKEN` no SonarQube Cloud; eu configuro o GitHub via `gh` depois do go-ahead | Respondido | y |
| Q9 O que nunca pode acontecer | As 7 linhas de `## Must never` | Respondido | y |
| Q10 As regras valem para admins e quem é dono de `.github/` | Sem bypass para ninguém; donos de `/.github/`: os 4 admins (`JoaoAJRomao`, `matheusmarks`, `lucaesposito22`, `IsaaczZj`) | Respondido | y |
| Q11 Ruleset e lint do workflow, que a Q5 deixou de fora mas a Q9 e a Q10 pressupõem | Incluir os dois: ruleset `main-ci` completo; zizmor + actionlint e `sha_pinning_required` no repositório | Respondido | y |

**Open questions:** none - all resolved or logged above.

## Answers

- Q1 Qual Sonar: "SonarQube Cloud, grátis para repositório público e sem servidor para manter; é o que o ARCHITECTURE.md cita (Recomendado)" - criterios 19, 22 / door 2 / Assumptions
- Q2 Quality gate bloqueia?: "Informativo agora; vira bloqueante quando existirem testes no frontend (B6) e no backend (Recomendado)" - criterio 21 / AD-003
- Q3 O que bloqueia: "Semgrep: achado novo ERROR ou WARNING. Trivy: HIGH ou CRITICAL que tenha correção; sem correção, só reporta (Recomendado)" - criterios 11, 12, 14, 16 / door 5 / AD-002
- Q4 9 HIGH da imagem base: "Adicionar `apk upgrade --no-cache` no estágio final do Dockerfile (Recomendado)" - criterio 16
- Q5 Extras: "Lint + build do frontend, com type-check do TS 7 (Recomendado)", "Cobertura com JaCoCo no backend, enviada ao Sonar (Recomendado)", "Scan da imagem Docker do backend + SBOM CycloneDX (Recomendado)", "Dependabot semanal para Maven, npm, Docker e Actions (Recomendado)", "Execução semanal no main, para pegar CVE nova (Recomendado)", "Ligar o secret scanning e o push protection do GitHub (Recomendado)" - criterios 4, 3, 16, 17, 23, 25, 24; não marcados: lint do workflow e ruleset (resolvidos na Q11) e CodeQL (Out of scope)
- Q6 Vitest: "Ficam na tarefa B6; quem fizer a B6 adiciona o passo na pipeline (Recomendado)" - Out of scope
- Q7 Ordem: "Em paralelo; só o Sonar espera o backend por causa da cobertura. O PR recebe todos os resultados juntos (Recomendado)" - Shape / criterio 19
- Q8 Configuração externa: "Você cria a organização, os 2 projetos e o SONAR_TOKEN no SonarQube Cloud; eu configuro o GitHub (ruleset, pin por SHA, secret scanning) via gh depois do seu ok (Recomendado)" - criterios 10, 24, 26
- Q9 Must never: "Sim, a lista está completa (Recomendado)" - Assumptions / criterios 5, 6, 7, 9, 10, 16, 26, 27 (os da coluna Criterion do Must never)
- Q10 Admins: "Sem exceção para ninguém, e os 4 admins são donos de .github/: quem mexe no workflow precisa da aprovação de outro admin (Recomendado)" - criterios 10, 26 / door 6
- Q11a Ruleset no main: "Sim, incluir; foi só um esquecimento na Q5 (Recomendado)" - criterio 10 / door 6
- Q11b Lint do workflow e pin exigido: "Sim, os dois (Recomendado)" - criterios 6, 26 / AD-001

## Differences from the source

None - the product matches the source (não há fonte visual; o pedido é texto)

## Sources

- Pedido do usuário (2026-12-08): "criar uma pipeline no github actions. Com semgrep, sonarqube, executar os testes unitários e por fim, rodar o trivy. to esquecendo de mais alguma coisa? Pode me sugerir algo a mais nessa pipeline?" - binding - define S1 a S4 e pede as sugestões da Q5
- `ARCHITECTURE.md` linha 22 (CI/CD: GitHub Actions, Testcontainers, JaCoCo, SonarCloud, Trivy) - binding - escolhe SonarQube Cloud e JaCoCo como padrão
- `fontes/backend/PLAN.md` §6.2 - binding - `./mvnw -B verify` com Testcontainers em todo PR
