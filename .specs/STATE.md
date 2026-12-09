# Project state

## Decisions

| ID | Decision | Rationale | Status | Date |
| --- | --- | --- | --- | --- |
| AD-001 | Toda action de terceiro nos workflows é referenciada por SHA completo de 40 caracteres, com a versão num comentário (`uses: owner/repo@<sha> # vX.Y.Z`); o Dependabot (`github-actions`) atualiza os SHAs | Em 2026-03-19 76 das 77 tags do `aquasecurity/trivy-action` foram reescritas para um infostealer (GHSA-69fq-xp46-6x23); tag é mutável, SHA não | active | 2026-12-08 |
| AD-002 | Na CI, bloqueia o merge: achado novo do Semgrep com severidade `ERROR` ou `WARNING`; vulnerabilidade ou misconfiguração do Trivy `HIGH`/`CRITICAL` com versão corrigida. Sem correção, só reporta. Exceção só em `.trivyignore.yaml` com `statement` e `expired_at` em até 90 dias | Usuário, Q3 do plano `ci-pipeline`: "Semgrep: achado novo ERROR ou WARNING. Trivy: HIGH ou CRITICAL que tenha correção; sem correção, só reporta (Recomendado)" | active | 2026-12-08 |
| AD-003 | O quality gate do SonarQube Cloud é informativo (`sonar.qualitygate.wait=false`) até existirem testes no frontend (B6) e no backend; quando existirem, passa a bloquear | Usuário, Q2 do plano `ci-pipeline`: "Informativo agora; vira bloqueante quando existirem testes no frontend (B6) e no backend (Recomendado)" | active | 2026-12-08 |
