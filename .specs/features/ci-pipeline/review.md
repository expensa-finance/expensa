# Review

**Verdict:** não atende. O job `semgrep` falha em toda execução, antes do scan, e o `ci-ok` fica vermelho mesmo sem achado. Não há captura em `.specs/features/ci-pipeline/captures/`.

Commits revistos: `7299d5e` … `8d5dd58`. Nada de CI ficou uncommitted. Os probes rodaram em `/tmp/expensa-ci-pipeline-review`. A imagem `semgrep/semgrep@sha256:6b9720fe4840fd9469f9189ce61a8cfa5ff6200c786e7ef5a822c3ec58f880c8` e a imagem descartável `expensa-review-apk:probe` foram apagadas depois. O repositório e os dados da aplicação não foram alterados, fora este arquivo.

## Findings

### O gate do Semgrep não executa

O job `semgrep` usa o container pinado acima. Dentro dele, `/bin/sh` é o busybox. A documentação do GitHub Actions diz que o shell padrão de um passo `run` dentro de container é `sh`. O passo Gate monta o comando com array de bash (`args=(...)`) e o workflow não define `shell: bash`. A imagem tem `/bin/bash`.

Probe: o script do passo Gate (a primeira linha é `args=(`) gravado em `/tmp/expensa-ci-pipeline-review/gate.sh`, executado com `sh -e` na imagem pinada.

Saída:

```
/bin/sh -> /bin/busybox
/tmp/gate.sh: line 1: syntax error: unexpected "("
script_exit:2
```

O passo sai 2. O job fica vermelho e o `ci-ok` também, inclusive quando não há achado `ERROR` ou `WARNING` (critérios 11 e 12; no `main` a spec espera 0). O `workflow-lint` deste commit imprime `workflow-lint ok` nesse `ci.yml` (actionlint 1.7.12 e zizmor 1.33.1).

## Notes

- Chave de documentação `AKIAIOSFODNN7EXAMPLE` em `.properties` sai 0; uma chave `AKIA` fora dessa allowlist sai 1 com `--severity HIGH,CRITICAL --ignore-unfixed`.
- `USER root` (DS-0002, HIGH) sai 1 com `--ignore-unfixed`; `fontes/backend/Dockerfile` sai 0 nesse gate.
- `trivy image --download-db-only` e `--download-java-db-only`, com os repositórios sem tag do workflow, saem 0; o Trivy 0.77.0 acrescenta `:2` e `:1`. O checksum Linux do binário confere com `.github/trivy/instalar.sh`.
- Imagem descartável `eclipse-temurin:25-jre-alpine` só com `apk upgrade --no-cache` (sem o jar) saiu 0 no gate `HIGH,CRITICAL --ignore-unfixed`; a imagem foi apagada.
- Os critérios 10, 24 e o `sha_pinning_required` do 26 não estão nos commits (as mensagens fecham 1–9, 11–23, 25 e 27); a leitura ao vivo do GitHub não foi feita.
- Sem `SONAR_TOKEN`, o job `sonar` termina verde, com o aviso no resumo, e o `ci-ok` não falha por isso.
- O checkout do Sonar é o padrão (depth 1). A doc do scanner descreve detecção automática de PR no GitHub Actions; esta revisão não enviou análise.
- JaCoCo 0.8.16 declara suporte a Java 25 desde o 0.8.14; `./mvnw test` não rodou aqui (o JDK local é 22).
