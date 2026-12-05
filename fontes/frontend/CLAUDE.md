# Frontend Expensa: regras para implementar telas a partir do Figma

Este arquivo reúne as **regras de código** para transformar o design em React. O que é o design (valores) e o que falta fazer (tarefas) ficam em outros documentos. Não copie esse conteúdo para cá, só aponte para ele.

| Assunto | Fonte oficial |
|---|---|
| Tokens (cores, fontes, raios, bordas, sombras) | [docs/design-tokens.md](../../docs/design-tokens.md) |
| Tarefas, responsáveis e decisões de escopo | [docs/TAREFAS.md](../../docs/TAREFAS.md) |
| Arquivo de design (Pencil) | [expensa_project.pen](../../expensa_project.pen), na raiz do repositório |
| Telas no Figma | `Expensa – Interfaces`, fileKey `kRLGJIgqPoAXfBTc25fPVZ` (frames soltos, sem componentes nem variáveis do Figma) |
| Arquitetura do produto | [ARCHITECTURE.md](../../ARCHITECTURE.md) |

Partes marcadas como **(a criar)** descrevem o padrão a seguir em algo que ainda não existe no código. Quando a tarefa correspondente for feita, atualize este arquivo.

## 1. Stack e build

| Item | Valor | Onde |
|---|---|---|
| UI | React 19 + TypeScript (strict) | `package.json`, `tsconfig.app.json` |
| Build/dev | Vite 8 com `@vitejs/plugin-react-swc` | `vite.config.ts` |
| Estilo | Tailwind CSS 4 via `@tailwindcss/vite` (sem `tailwind.config.js`) | `vite.config.ts`, `src/index.css` |
| Rotas | React Router 8 (`createBrowserRouter`) | `src/router.tsx` |
| Dados | axios + TanStack Query 5 | `src/utils/api.ts`, `src/utils/queryClient.ts` |
| Validação | Zod 4 | `src/schemas/` |
| Toasts | Sonner (`<Toaster>` já montado) | `src/providers/AppProviders.tsx` |
| Lint | ESLint 10 + typescript-eslint + react-hooks + react-refresh | `eslint.config.js` |
| Ambiente | Node >= 26.14 (`.nvmrc`), pnpm 12.26 | `package.json` |

Comandos: `pnpm dev`, `pnpm build` (roda `tsc -b` com TypeScript 7 e depois `vite build`), `pnpm lint`.

Não há Storybook, CSS Modules, styled-components nem biblioteca de UI (shadcn, MUI etc.). Não adicione nenhum deles sem combinar com o time. Bibliotecas já previstas no TAREFAS.md (MSW na B2, Vitest na B6) entram pelas tarefas delas.

## 2. Estrutura de pastas

```
fontes/frontend/
├─ index.html            # <html lang="pt-BR">; title vazio e favicon tre-ce.ico herdados do template
├─ public/               # arquivos com URL fixa (favicon, manifest do PWA)
└─ src/
   ├─ main.tsx           # monta <App/> e importa index.css
   ├─ App.tsx            # AppProviders + RouterProvider
   ├─ router.tsx         # createBrowserRouter([]), ainda sem rotas (tarefa B1)
   ├─ index.css          # só `@import "tailwindcss";`, tema ainda não aplicado (tarefa A1)
   ├─ providers/         # AppProviders (QueryClient, Toaster, Devtools em dev)
   ├─ pages/             # uma pasta por tela (vazio)
   ├─ components/        # componentes reutilizáveis (vazio)
   ├─ services/          # hooks useXxxQuery / useXxxMutation (vazio)
   ├─ schemas/           # schemas Zod + tipos via z.infer (vazio)
   ├─ assets/            # expensa-icone.svg, expensa-logo.svg
   └─ utils/             # api.ts (axios), queryClient.ts
```

Onde cada coisa vai:

- **Telas** em `src/pages/<Tela>/<Tela>.tsx` (ex.: `src/pages/Inicio/Inicio.tsx`), registradas em `src/router.tsx`. Peças usadas por uma única tela ficam na pasta dela.
- **Primitivos** em `src/components/ui/`. A lista combinada está na tarefa A2: Button, Input, Chip, Card, ProgressBar, Badge, Money e Waveform.
- **Layouts** (`AppShell` e `AuthLayout`, tarefa B1) em `src/components/layout/`.
- **Dados** nunca são buscados com axios direto no componente. Crie um hook em `src/services/` usando `api` + TanStack Query, e valide a resposta com Zod.

```tsx
// src/services/useDespesasQuery.ts
import { useQuery } from "@tanstack/react-query";
import { api } from "../utils/api";
import { despesaListSchema } from "../schemas/despesa";

export function useDespesasQuery() {
  return useQuery({
    queryKey: ["despesas"],
    queryFn: async () => despesaListSchema.parse((await api.get("/transacoes")).data),
  });
}
```

## 3. Tokens no código (a criar, tarefa A1)

Os **valores** estão em [docs/design-tokens.md](../../docs/design-tokens.md). Esta seção só define **como** eles entram no código.

- Defina os tokens com `@theme` em `src/index.css`. Não crie `tailwind.config.js` nem arquivos de tokens em JS/JSON.
- Nome do token = nome da variável do design, em kebab-case, com o prefixo do namespace do Tailwind: `paper` → `--color-paper` → `bg-paper`; `inkSoft` → `--color-ink-soft` → `text-ink-soft`; `text-secondary` → `--color-text-secondary` → `text-text-secondary`.
- As cores "sem variável" da seção 2 do design-tokens.md entram com os nomes sugeridos lá (`--color-mint-mid`, `--color-on-dark-muted` etc.). Não invente outro nome.
- Fontes: `--font-sans` (Inter), `--font-display` (Space Grotesk) e `--font-mono` (IBM Plex Mono). Carregue as três do Google Fonts no `index.html`, só com os pesos listados no design-tokens.md.
- Raios, sombras e desfoques que se repetem viram tokens (`--radius-*`, `--shadow-*`). Valores que aparecem uma vez só podem ficar como classe arbitrária.
- Mudou o design? Atualize primeiro o design-tokens.md e depois o `@theme`.

## 4. Estilo

- **Só Tailwind, com utilitários no JSX.** Nada de CSS Modules, styled-components ou `style={{}}` (exceção: valores dinâmicos, como a largura de uma barra de progresso).
- **Cores sempre pelos tokens** (`bg-paper`, `text-text-secondary`, `bg-accent`, `border-line`). Nunca copie um hex do Figma para uma classe arbitrária (`bg-[#17624B]`). Se uma cor não tiver token, adicione o token (seção 3) em vez de usar o hex.
- Transparência pelo modificador sobre o token: `bg-ink/10`, `border-white/10`, `text-white/85`.
- **Estilos globais** só em `src/index.css`: o `@theme` e um `@layer base` para o `body` (`bg-paper text-text-primary font-sans antialiased`).
- **Variantes de componente** (primário, secundário, escuro; tamanhos) ficam num objeto de classes dentro do componente. Não há `clsx`/`cva` instalados: junte as classes com template string até o time decidir adicionar uma lib.

```tsx
// src/components/ui/Button.tsx
import type { ButtonHTMLAttributes } from "react";

const variants = {
  primary: "bg-accent text-paper hover:bg-accent/90",
  secondary: "bg-card text-text-primary border border-line hover:bg-tint",
  dark: "bg-dark-soft text-paper hover:bg-dark-soft/80",
} as const;

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof variants };

export function Button({ variant = "primary", className = "", ...props }: Props) {
  return (
    <button
      className={`inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-[13.5px] font-medium transition-colors ${variants[variant]} ${className}`}
      {...props}
    />
  );
}
```

### Responsividade

O design tem duas famílias de tela: **mobile** (390 px) e **web** (1440 px, com sidebar). Implemente mobile-first:

- Base (sem prefixo): layout mobile do design.
- `lg:` (>= 1024 px): layout web (sidebar fixa à esquerda, conteúdo em grid). O `AppShell` troca a barra inferior pela sidebar nesse breakpoint.
- Containers sem largura fixa em px: use `w-full`, `max-w-*`, `flex` e `grid`.

## 5. Ícones (a criar)

O design usa exclusivamente **Lucide**, com stroke padrão e tamanhos de 14 a 18 px (16 px é o mais comum). Use o pacote `lucide-react`, que ainda não está instalado (`pnpm add lucide-react`, na tarefa A2).

```tsx
import { Mic } from "lucide-react";

<Mic className="size-4 text-paper" aria-hidden />
```

- O nome no design é kebab-case e vira PascalCase no import: `shopping-cart` → `ShoppingCart`, `chart-pie` → `ChartPie`.
- Cor via `text-*` (o Lucide usa `currentColor`), tamanho via `size-*`.
- Não desenhe ícones em SVG à mão nem exporte ícones do Figma como imagem.
- Ícones do design: arrow-down-right, arrow-up-right, bell, calendar, car, chart-pie, check, chevron-down/left/right, coffee, credit-card, download, eye-off, fuel, heart-pulse, house, keyboard, lock, mail, mic, pencil, receipt, rotate-ccw, search, shopping-cart, sliders-horizontal, sparkles, square, store, user, utensils, wallet, x. (`battery-full`, `signal` e `wifi` são da barra de status simulada do mock e não entram no app.)
- Os ícones de categoria (por exemplo Alimentação → `utensils`, Mercado → `shopping-cart`, Transporte → `car`, Saúde → `heart-pulse`, Casa → `house`; confira as demais no design) ficam num mapa único em `src/utils/categoriaIcones.ts`, não espalhados pelas telas.

## 6. Assets

- **Logo:** já exportado em `src/assets/expensa-logo.svg` (ícone + palavra, 122×30) e `src/assets/expensa-icone.svg` (só o ícone, 96×96). Importe esses arquivos ou crie um componente `Logo` que os usa. Não reexporte o logo do Figma.
- `src/assets/`: imagens e SVGs importados pelo código (`import logo from "../assets/expensa-logo.svg"`). O Vite gera hash no nome e otimiza no build.
- `public/`: só o que precisa de URL fixa. O favicon atual (`tre-ce.ico`) veio de outro projeto. Troque pelo `expensa-icone.svg` junto com os ícones do PWA (tarefa A6).
- Não há CDN nem pipeline de otimização além do Vite. Em produção, o Nginx serve o build estático (ver ARCHITECTURE.md).
- O design não tem fotos. Se aparecerem, use WebP/AVIF em `src/assets/`.

## 7. Fluxo para implementar uma tela do Figma

1. Pegue a tarefa no [TAREFAS.md](../../docs/TAREFAS.md) (nome em Responsável, status `Em andamento`, branch `feat/<id>-<slug>`).
2. Pegue o `nodeId` do frame no Figma (no link, `node-id=1-343` vira `1:343`) e use `get_design_context` / `get_screenshot` do Figma MCP. O plano Starter limita as chamadas: prefira uma chamada por frame e, se o limite acabar, use os PNGs de `docs/design/` (ver Decisões no TAREFAS.md).
3. O código que o MCP retorna é só **referência**: ele vem com hex e px absolutos. Converta para os tokens (seção 3), para as classes padrão do Tailwind e para os componentes de `src/components/`.
4. Reutilize componentes antes de criar novos. Se um padrão se repete em duas ou mais telas (campo, linha de despesa, card de métrica, pill de categoria), extraia para `src/components/`.
5. Valores em dinheiro com `font-mono` e o componente `Money`. Formatação com `Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" })` e datas com `Intl.DateTimeFormat("pt-BR")`, pelos formatadores da tarefa B2.
6. Textos da interface em português do Brasil, iguais aos do design.
7. Dados de exemplo do design não vão fixos nas telas. Use os hooks de `src/services/`, servidos pelos mocks do MSW (tarefa B2) até a API existir.
8. Antes de abrir o PR, compare com o `get_screenshot` do frame e rode `pnpm lint` e `pnpm build`.

## 8. Mapa das telas

Escopo e responsáveis seguem o TAREFAS.md. Login com Google e a landing page estão fora da fase 1.

| Frame no Figma | Rota sugerida | Layout | Tarefa |
|---|---|---|---|
| Entrar / App Web · Entrar | `/entrar` | mobile / web | A3 |
| Criar Conta / App Web · Criar Conta | `/criar-conta` | mobile / web | A3 |
| Ouvindo / App Web · Registrar por voz | `/app/registrar` | mobile / web | A4 |
| Confirmar Despesa | `/app/registrar/confirmar` | mobile | A4 |
| Despesa Salva | `/app/registrar/sucesso` | mobile | A4 |
| Home / App Web Expensa (Visão geral) | `/app` | mobile / web | B3 |
| Despesas / App Web · Despesas | `/app/despesas` | mobile / web | B4 |
| App Web · Orçamento | `/app/orcamento` | web | A5 |
| Relatórios | `/app/relatorios` | mobile | B5 |
| Site Expensa | `/` (landing) | web | fora da fase 1 |
| Marca Expensa | — | — | já em `src/assets/` |
