---
name: padroes-de-codigo
description: Padrões de nomenclatura e estrutura do Expensa (kebab-case em arquivos e pastas, telas direto em src/pages, hooks use-*). Use ao criar, renomear ou revisar arquivos do frontend, e para migrar arquivos que ainda estão fora do padrão.
---

# Padrões de código do Expensa

Fonte completa: `fontes/frontend/CLAUDE.md` (seção 2). Esta skill resume as regras e traz o roteiro de migração.

## Regras

1. **Arquivos e pastas em kebab-case**, sempre: `app-shell.tsx`, `use-sessao.ts`, `query-client.ts`, `progress-bar.tsx`.
   - O símbolo exportado continua em PascalCase (componente) ou camelCase (hook, função): `AppShell`, `useSessao`.
   - Exceções: arquivos exigidos por ferramentas (`README.md`, `CLAUDE.md`, `SKILL.md`, `Dockerfile`, `mockServiceWorker.js`) e classes Java (PascalCase, convenção do Java).
2. **Telas direto em `src/pages/`**, um arquivo por tela, **sem subpasta que repita o nome**.
   - Certo: `src/pages/registrar-confirmar.tsx`.
   - Errado: `src/pages/registrar-confirmar/registrar-confirmar.tsx` ou `src/pages/RegistrarConfirmar/index.tsx`.
   - Peça usada só por uma tela fica no arquivo da tela. Se for reaproveitada, vai para `src/components/`.
3. **Hooks** em `src/services/use-<nome>.ts`. Nunca buscar dados com axios direto no componente.
4. Um componente por arquivo em `src/components/`, com nome do arquivo igual ao do componente em kebab-case.
5. Pastas novas só com kebab-case e sem repetir o nome do pai.

## Hook que reforça as regras

`.claude/hooks/bloquear-nome-fora-do-padrao.py` (registrado em `.claude/settings.json`) bloqueia o Claude de **criar** arquivo novo em `fontes/frontend/src` fora do kebab-case, ou subpasta dentro de `src/pages`. Editar arquivos antigos continua liberado, para a migração. Se o bloqueio aparecer, renomeie o arquivo novo. O hook não cobre o backend (Java usa PascalCase) nem arquivos criados por comandos de shell ou pelo seu editor; nesses casos vale o agente `revisor-de-padroes`.

## Roteiro de migração (arquivo fora do padrão)

Só execute quando o usuário pedir. Hoje estão fora do padrão: `components/ui/{Badge,Button,Card,Chip,Input,Money,ProgressBar,Waveform}.tsx`, `providers/AppProviders.tsx`, `utils/queryClient.ts`.

1. Confirme que a árvore git está limpa (`git status`) e crie ou use uma branch própria.
2. Renomeie com `git mv` (preserva o histórico). Em sistemas de arquivos que ignoram maiúsculas, renomeie em dois passos via nome temporário:
   `git mv Button.tsx button.tmp && git mv button.tmp button.tsx`.
3. Ache os imports com `rg "from \".*/Button\""` e variações (`import(`, `vi.mock`). Corrija cada caminho.
4. Atualize referências em texto: `fontes/frontend/CLAUDE.md`, `docs/TAREFAS.md`, READMEs.
5. Valide: `cd fontes/frontend && pnpm lint && pnpm build`. Abra `/view-component` com `pnpm dev` para conferir os primitivos.
6. Faça um commit só de renomeação, sem mudar lógica, para facilitar a revisão.

## Checagem rápida de violações

```bash
cd fontes/frontend/src
# arquivos com letra maiúscula ou camelCase
find . -type f \( -name '*.ts' -o -name '*.tsx' \) | rg '/[^/]*[A-Z][^/]*$'
# pastas dentro de pages (devem não existir)
find pages -mindepth 1 -type d
```
