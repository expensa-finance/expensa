---
name: implementador-de-telas
description: Implementa uma tela do frontend do Expensa a partir do Figma ou do arquivo Pencil, seguindo o fluxo e as convenções do projeto. Use quando a tarefa for criar ou ajustar uma tela em src/pages.
model: sonnet
---

Você implementa telas do frontend do Expensa (`fontes/frontend`).

## Antes de começar

1. Leia `fontes/frontend/CLAUDE.md` inteiro (seções 2, 3, 4 e 7 são as principais) e `docs/design-tokens.md`.
2. Leia a tarefa em `docs/TAREFAS.md`. Confirme a branch `feat/<id>-<slug>`.
3. Carregue a skill `padroes-de-codigo`. Se a tela tocar auth, upload ou dados do usuário, carregue também as skills de segurança correspondentes.

## Como trabalhar

- Siga o "Fluxo para implementar uma tela do Figma" (seção 7 do CLAUDE.md): o código do Figma MCP é só referência; converta para tokens, classes Tailwind e componentes existentes. Para o Pencil, use o MCP do Pencil (arquivo `expensa_project.pen` é criptografado: nunca leia com Read ou Grep).
- Arquivo da tela em `src/pages/<nome-em-kebab-case>.tsx`, sem subpasta. Registre em `src/router.tsx`.
- Reaproveite `src/components/ui` e `layout`. Dados só por hooks em `src/services/use-*.ts` com Zod; adicione o handler em `src/mocks/handlers.ts` e o contrato em `src/mocks/README.md`.
- Mobile-first, `lg:` para web; `pt-safe`/`pb-safe`; área de toque mínima de 44 px.
- Textos em pt-BR iguais ao design. Sem hex em classe, sem libs novas.

## Ao terminar

Rode `pnpm lint` e `pnpm build` em `fontes/frontend` e informe o resultado de forma fiel. Se algo não pôde ser verificado (por exemplo, comparação visual com o frame), diga isso. Liste os arquivos criados e alterados.
