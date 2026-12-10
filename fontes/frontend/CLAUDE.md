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
| Dados | axios + TanStack Query 5 | `src/utils/api.ts`, `src/utils/query-client.ts` |
| Validação | Zod 4 | `src/schemas/` |
| Toasts | Sonner (`<Toaster>` já montado) | `src/providers/app-providers.tsx` |
| Mocks da API | MSW 3, só em `pnpm dev` (desliga com `VITE_API_MOCK=false`) | `src/mocks/` (contrato no README da pasta) |
| Lint | ESLint 10 + typescript-eslint + react-hooks + react-refresh | `eslint.config.js` |
| Ambiente | Node >= 26.14 (`.nvmrc`), pnpm 12.26 | `package.json` |
| PWA | `vite-plugin-pwa` (manifest e service worker) + `workbox-window`; ícones com `@vite-pwa/assets-generator` | `vite.config.ts`, `pwa-assets.config.ts`; ver seção 9 |

Comandos: `pnpm dev`, `pnpm build` (roda `tsc -b` com TypeScript 7 e depois `vite build`), `pnpm preview` (serve o build, com o service worker), `pnpm lint`, `pnpm test` (Vitest: contas e conversões, em arquivos `*.test.ts` ao lado do código), `pnpm test:e2e` (Playwright: telas, com a API simulada, ver [docs/plano-de-testes.md](../../docs/plano-de-testes.md)), `pnpm test:e2e:real` (Playwright contra a API de verdade, só Chromium; precisa do compose completo no ar, ver [e2e-real/README.md](e2e-real/README.md)) e `pnpm gerar-icones-pwa` (refaz os ícones do PWA a partir de `public/favicon.svg`).

Não há Storybook, CSS Modules, styled-components nem biblioteca de UI (shadcn, MUI etc.). Não adicione nenhum deles sem combinar com o time. Bibliotecas já previstas no TAREFAS.md (Vitest na B6) entram pelas tarefas delas.

Variáveis de ambiente: veja `.env.exemple` (tipos em `src/env.d.ts`). Com os mocks desligados, o proxy do Vite manda `/api` para `BACKEND_PROXY_TARGET`. Deixe `VITE_BACKEND_BASE_URL` vazio: a API precisa estar na mesma origem do app para o cookie `XSRF-TOKEN` ser lido.

## 2. Estrutura de pastas

```
fontes/frontend/
├─ index.html            # <html lang="pt-BR">; título, description, theme-color, viewport-fit=cover e favicon.svg
├─ public/               # arquivos com URL fixa: favicon.svg, ícones do PWA (pwa-192x192.png, pwa-512x512.png, maskable-icon-512x512.png, apple-touch-icon-180x180.png, gerados) e mockServiceWorker.js (gerado pelo MSW)
└─ src/
   ├─ main.tsx           # liga o MSW em dev, monta <App/> e importa index.css
   ├─ App.tsx            # AppProviders + RouterProvider
   ├─ router.tsx         # mapa das rotas, guards e layouts (seção 8)
   ├─ index.css          # @theme com os tokens, fontes (@fontsource) e utilitários pt-safe/pb-safe
   ├─ providers/         # app-providers.tsx (QueryClient, Toaster, Devtools em dev)
   ├─ pages/             # um arquivo por tela, sem subpastas; em-construcao.tsx marca as rotas sem tela, pagina-de-erro.tsx é o 404
   ├─ components/        # ui/ (primitivos da A2), layout/ (app-shell, auth-layout, guardas, logo, raiz, tela-carregando, tela-sem-conexao), auth/, feedback/ (esqueleto, erro-ao-carregar, lista-carregando, aviso-de-conexao e aviso-de-atualizacao), despesas/ (as peças da tela Despesas, mais linha-despesa, icone-categoria, seletor-de-mes, pilula-variacao e barras-da-semana, usadas também por outras telas), inicio/ (as peças da tela Início), relatorios/ (as peças da tela Relatórios), orcamento/ (cartão da meta global, cartões por categoria e diálogo Ajustar metas) e registrar/ (gravador, formulário de revisão e painel de revisão da A4)
   ├─ services/          # hooks useXxxQuery / useXxxMutation; use-sessao.ts (quem está logado), use-transacoes-query.ts, use-categorias-query.ts, use-orcamento-query.ts, use-mes-selecionado.ts (?mes= da URL), use-dados-inicio.ts, use-dados-despesas.ts, use-dados-orcamento.ts, use-dados-relatorios.ts e use-filtros-despesas.ts (dados e filtros de cada tela), use-salvar-orcamento-mutation.ts, use-formulario-de-metas.ts, use-media-query.ts e use-eh-web.ts (breakpoint `lg`), use-titulo-da-pagina.ts (título da aba, lido do `handle.titulo` da rota) e use-foco-na-troca-de-rota.ts (leva o foco ao `<h1>` quando o caminho muda), use-gravador.ts (MediaRecorder), use-registro-por-voz.ts (grava, envia e espera a IA), use-revisao-do-rascunho.ts (formulário de confirmar), use-mensagem-query.ts, use-enviar-mensagem-mutation.ts, use-rascunho-mutations.ts, use-transacao-query.ts, use-reproduzir-audio.ts e use-online.ts
   ├─ schemas/           # schemas Zod + tipos via z.infer: usuario, auth, categoria, transacao, orcamento, mensagem, comum
   ├─ mocks/             # MSW: handlers.ts (rotas), dados.ts (exemplos do design), browser.ts
   ├─ assets/            # expensa-icone.svg, expensa-logo.svg
   └─ utils/             # api.ts (axios + erros), formatters.ts (BRL, datas e meses), resumo-despesas.ts (totais, variação, agrupamentos e busca), resumo-orcamento.ts (uso dos limites, limite diário e previsão), campos-das-metas.ts (texto do formulário de metas), insight-do-mes.ts (frase de destaque de Relatórios), exportar-csv.ts, categoria-icones.ts, estilos.ts (`foco`, anel de foco do teclado com o token `focus`), entrada-de-formulario.ts (ler valor digitado, data-hora de `datetime-local` e ids da URL), query-client.ts
```

Onde cada coisa vai:

- **Nomes de arquivo e pasta em kebab-case**, sempre: `app-shell.tsx`, `use-sessao.ts`, `pagina-de-erro.tsx`. O componente ou hook exportado continua em PascalCase/camelCase (`AppShell`, `useSessao`). Isso vale também para os primitivos de `components/ui/` (`button.tsx`, `progress-bar.tsx`). A skill `padroes-de-codigo` (em `.claude/skills/`) resume essas regras.
- **Telas** direto em `src/pages/`, um arquivo por tela e sem subpastas: `src/pages/inicio.tsx`, `src/pages/registrar-confirmar.tsx`. Registre em `src/router.tsx`. Peças usadas por uma única tela ficam no próprio arquivo da tela; se forem reaproveitadas, vão para `src/components/`.
- **Tela com versão celular e web** (como Início, Despesas e Relatórios): a página em `src/pages/` só chama o hook de dados (`services/use-dados-<tela>.ts`) e escolhe entre `<Tela>Celular` e `<Tela>Web` com `useEhWeb()`. As peças ficam em `src/components/<tela>/`, um componente por arquivo. Estado de carregando e de erro usam `components/feedback/`; o anel de foco vem de `foco` em `utils/estilos.ts`. O `<main>` do `AppShell` é uma coluna flex com a altura da tela: com `flex-1` na raiz da tela, o estado vazio do celular fica no meio do espaço livre (como em Despesas e Relatórios).
- **Primitivos** em `src/components/ui/` (tarefa A2): Button, Input, Chip, Card, ProgressBar, Badge, Money e Waveform. Para ver todos no navegador, rode `pnpm dev` e abra `/view-component` (rota só de desenvolvimento, em `src/pages/view-component.tsx`). Ao criar ou mudar um primitivo, atualize essa página.
- **Layouts** em `src/components/layout/`:
  - `AppShell`: telas de `/app`. Sidebar na web (`lg:`) e barra inferior flutuante no celular, que já reserva o espaço de baixo do `<main>`. Cada tela faz o próprio cabeçalho e usa `pt-safe` no topo. Para esconder a barra no celular (tela cheia), ponha `handle: { semBarraInferior: true }` na rota, como no fluxo `/app/registrar`.
  - `AuthLayout`: Entrar e Criar conta. Fundo escuro; na web, a vitrine à esquerda e o conteúdo num cartão à direita. A tela entra como uma coluna flex: título, subtítulo e formulário, sem repetir a marca nem o cartão. O layout limita a largura (`max-w-md`, no cartão da web e no celular) e, no celular, centraliza o conteúdo na vertical: não use espaçador para empurrar o botão para baixo.
  - `Guardas`: `RotaProtegida` (sem sessão, vai para `/entrar` guardando a URL em `location.state.de`) e `RotaVisitante` (com sessão, volta para essa URL ou `/app`).
- **Tela nova:** crie a página e troque o `element` com `EmConstrucao` da rota em `router.tsx`. Dê à rota o título da aba (`handle: titulo("Nome")`), garanta um só `<h1>` (pode ser `sr-only`) e inclua a rota em `e2e/estrutura.spec.ts` e `e2e/acessibilidade.spec.ts`.
- **Acessibilidade:** texto de apoio usa `text-text-secondary` (o `text-tertiary` só vale em ícones decorativos, porque não passa de 4,5:1). Anel de foco sempre pelo `foco` de `utils/estilos.ts` (ou `outline-focus` quando precisar de `focus-within`). O axe (`e2e/acessibilidade.spec.ts`) só varre a tela carregada: o esqueleto de carregamento usa `aria-busy`, e o teste espera ele sumir.
- **Dados** nunca são buscados com axios direto no componente. Crie um hook em `src/services/` usando `api` + TanStack Query, e valide a resposta com Zod.

```tsx
// src/services/use-despesas-query.ts
import { useQuery } from "@tanstack/react-query";
import { api } from "../utils/api";
import { transacaoListSchema } from "../schemas/transacao";

export function useDespesasQuery() {
  return useQuery({
    queryKey: ["despesas"],
    queryFn: async () => transacaoListSchema.parse((await api.get("/transacoes")).data),
  });
}
```

- **Erros da API:** mostre com `mensagemDeErro(error)` (texto em pt-BR, usa o `detail` do backend) e preencha os erros dos campos de formulário com `errosDeCampo(error)`. Os dois ficam em `src/utils/api.ts`.
- **Sessão:** `useSessaoQuery()` (em `src/services/use-sessao.ts`) diz quem está logado (`null` se ninguém). Dentro de `/app`, use `useUsuario()`, que nunca é `null`. Depois do login ou do cadastro, grave o usuário com `queryClient.setQueryData(sessaoQueryKey, usuario)`: o `RotaVisitante` redireciona sozinho. No logout, grave `null`.
- **Sessão expirada:** quando a API responde 401 (fora de `/auth/*`), o `api.ts` chama quem se registrou com `aoExpirarSessao(fn)`. O `RotaProtegida` se registra: limpa o cache, mostra um toast e volta para `/entrar`.
- **Rota nova na API:** adicione o handler em `src/mocks/handlers.ts` e a linha no contrato do `src/mocks/README.md`, no mesmo PR do hook.

## 3. Tokens no código

Os **valores** estão em [docs/design-tokens.md](../../docs/design-tokens.md). Esta seção só define **como** eles entram no código. O `@theme` já está implementado em `src/index.css` (tarefa A1); para um token novo, siga as regras abaixo.

- Defina os tokens com `@theme` em `src/index.css`. Não crie `tailwind.config.js` nem arquivos de tokens em JS/JSON.
- Nome do token = nome da variável do design, em kebab-case, com o prefixo do namespace do Tailwind: `paper` → `--color-paper` → `bg-paper`; `inkSoft` → `--color-ink-soft` → `text-ink-soft`; `text-secondary` → `--color-text-secondary` → `text-text-secondary`.
- As cores "sem variável" da seção 2 do design-tokens.md entram com os nomes sugeridos lá (`--color-mint-mid`, `--color-on-dark-muted` etc.). Não invente outro nome.
- Fontes: `--font-sans` (Inter), `--font-display` (Space Grotesk) e `--font-mono` (IBM Plex Mono). As três são self-hosted com `@fontsource` (`@fontsource-variable/space-grotesk`, `@fontsource-variable/inter` e `@fontsource/ibm-plex-mono`), importadas no `index.css`, só com os pesos listados no design-tokens.md. Não use Google Fonts: o PWA precisa abrir offline e não deve depender de domínio externo.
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
- Áreas seguras do celular e altura da tela (`pb-safe`, `min-h-dvh`) seguem a seção 9.
- Containers sem largura fixa em px: use `w-full`, `max-w-*`, `flex` e `grid`.

## 5. Ícones

O design usa exclusivamente **Lucide**, com stroke padrão e tamanhos de 14 a 18 px (16 px é o mais comum). Use o pacote `lucide-react` (instalado na A2). Os componentes de `components/ui` recebem o ícone como prop (`icon={Mic}`).

```tsx
import { Mic } from "lucide-react";

<Mic className="size-4 text-paper" aria-hidden />
```

- O nome no design é kebab-case e vira PascalCase no import: `shopping-cart` → `ShoppingCart`, `chart-pie` → `ChartPie`.
- Cor via `text-*` (o Lucide usa `currentColor`), tamanho via `size-*`.
- Não desenhe ícones em SVG à mão nem exporte ícones do Figma como imagem.
- Ícones do design: arrow-down-right, arrow-up-right, bell, calendar, car, chart-pie, check, chevron-down/left/right, coffee, credit-card, download, eye-off, fuel, heart-pulse, house, keyboard, lock, mail, mic, pencil, receipt, rotate-ccw, search, shopping-cart, sliders-horizontal, sparkles, square, store, user, utensils, wallet, x. (`battery-full`, `signal` e `wifi` são da barra de status simulada do mock e não entram no app.)
- Os ícones de categoria (por exemplo Alimentação → `utensils`, Mercado → `shopping-cart`, Transporte → `car`, Saúde → `heart-pulse`, Casa → `house`; confira as demais no design) ficam num mapa único em `src/utils/categoria-icones.ts`, não espalhados pelas telas.

## 6. Assets

- **Logo:** use o componente `Logo` (`src/components/layout/logo.tsx`), com `tone="light" | "dark"`, `size="md" | "lg"` e `somenteMarca`. Ele desenha a marca com os tokens porque o design tem uma versão para fundo escuro, que os SVGs não têm. Os SVGs de `src/assets/` (`expensa-logo.svg`, 122×30, e `expensa-icone.svg`, 96×96) ficam para o favicon e os ícones do PWA. Não reexporte o logo do Figma.
- `src/assets/`: imagens e SVGs importados pelo código (`import logo from "../assets/expensa-logo.svg"`). O Vite gera hash no nome e otimiza no build.
- `public/`: só o que precisa de URL fixa (favicon, ícones do PWA). O favicon é `public/favicon.svg`, cópia de `src/assets/expensa-icone.svg`. Os ícones do PWA saem dele com `pnpm gerar-icones-pwa` (seção 9).
- Não há CDN nem pipeline de otimização além do Vite. Em produção, o Nginx serve o build estático (ver ARCHITECTURE.md).
- O design não tem fotos. Se aparecerem, use WebP/AVIF em `src/assets/`.

## 7. Fluxo para implementar uma tela do Figma

1. Pegue a tarefa no [TAREFAS.md](../../docs/TAREFAS.md) (nome em Responsável, status `Em andamento`, branch `feat/<id>-<slug>`).
2. Pegue o `nodeId` do frame no Figma (no link, `node-id=1-343` vira `1:343`) e use `get_design_context` / `get_screenshot` do Figma MCP. O plano Starter limita as chamadas: prefira uma chamada por frame e, se o limite acabar, use os PNGs de `docs/design/` (ver Decisões no TAREFAS.md).
3. O código que o MCP retorna é só **referência**: ele vem com hex e px absolutos. Converta para os tokens (seção 3), para as classes padrão do Tailwind e para os componentes de `src/components/`.
4. Reutilize componentes antes de criar novos. Se um padrão se repete em duas ou mais telas (campo, linha de despesa, card de métrica, pill de categoria), extraia para `src/components/`.
5. Valores em dinheiro com `font-mono` e o componente `Money`. Formate sempre pelos helpers de `src/utils/formatters.ts`, nunca com `Intl` ou `toFixed` direto na tela: `formatarMoeda` ("R$ 1.842,60"), `formatarDataExtenso` ("Quinta, 13 de março"), `formatarDataHoraRelativa` ("Hoje, 08:12", "11 mar, 17:15"), `formatarDiaRelativo`, `formatarMesAno`, `formatarDuracao` ("0:07") e `chaveMes`/`chaveDia` para filtros e agrupamento. Para converter datas que vêm da API, use `parseData`, nunca `new Date("2025-03-13")`, que no Brasil volta um dia.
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
| App Web · Orçamento | `/app/orcamento` | web (no celular, empilhado; acesso pelo limite do Início) | A5 |
| Relatórios | `/app/relatorios` | mobile / web (sem frame: mesmas peças no grid da web) | B5 |
| Site Expensa | `/` (landing) | web | fora da fase 1 |
| Marca Expensa | — | — | componente `Logo` e `src/assets/` |

`/` redireciona para `/app` (a landing está fora da fase 1). Rotas desconhecidas mostram a `PaginaDeErro` (`src/pages/pagina-de-erro.tsx`), que também é o `errorElement` da raiz.

## 9. PWA

O Expensa é um PWA (ARCHITECTURE.md): no celular, ele pode ser instalado e abrir em tela cheia, como um app. O manifest, o service worker e o offline foram feitos na tarefa **A6**. As regras abaixo continuam valendo para telas novas.

### Desde já (A1 e B1 feitas)

- **`index.html` (feito na A1):** já tem `<title>`, `description`, `theme-color` com a cor `paper` e o viewport com `viewport-fit=cover`, que deixa o app ocupar a área do notch e da barra de gestos, desde que o layout respeite as áreas seguras (próximo item). Não bloqueie o zoom (`maximum-scale`, `user-scalable=no`), porque isso prejudica a acessibilidade.
- **Favicon (feito na A1):** `public/favicon.svg`, cópia de `src/assets/expensa-icone.svg`.
- **Áreas seguras:** os utilitários `pt-safe` e `pb-safe` já existem em `src/index.css` (A1). Use-os em tudo que encosta na borda da tela: a barra inferior do mobile, o topo das telas e as telas escuras de tela cheia (Ouvindo, Entrar). O `AppShell` (B1) é o primeiro a usá-los.

  ```tsx
  <nav className="fixed inset-x-0 bottom-0 pb-safe lg:hidden">…</nav>
  ```

- **Altura da tela (B1):** use `min-h-dvh`/`h-dvh` em vez de `h-screen`/`100vh`. No celular, o `100vh` não desconta a barra do navegador e corta o rodapé.
- **Toque:** área de toque de pelo menos 44×44 px em botões e itens de navegação, mesmo quando o ícone é menor.

### Na gravação de voz (A4)

- O `MediaRecorder` e o `getUserMedia` só funcionam em contexto seguro: HTTPS ou `localhost`. Para testar no celular durante o desenvolvimento, use um túnel HTTPS, não o IP da rede local.
- O Safari do iPhone não grava `audio/webm`. Escolha o formato com `MediaRecorder.isTypeSupported` (`audio/webm;codecs=opus` com fallback para `audio/mp4`) e envie o `mimeType` junto ao áudio para a API.
- Peça a permissão do microfone só quando a pessoa tocar em "Falar uma despesa", nunca ao abrir o app. Trate a recusa com uma mensagem e o caminho para tentar de novo.

### Instalação e offline (feito na A6)

- O `vite-plugin-pwa` gera o manifest e o service worker com Workbox (`vite.config.ts`). Não escreva o service worker à mão. Em `pnpm dev` ele fica desligado (lá o service worker é o do MSW); para testar, use `pnpm build` e `pnpm preview`. O build não tem mocks (o MSW só liga em `pnpm dev`, seja qual for o `VITE_API_MOCK`), então o preview precisa do backend de pé: `docker compose up` em `fontes/backend` (com o `.env` criado a partir do `.env.example`) e `BACKEND_PROXY_TARGET` apontando para o `SERVER_PORT` dele. Sem backend, o app abre na tela "O servidor está com problemas" e o log do preview mostra `http proxy error: /api/me`. Enquanto o backend não tiver as rotas de auth (`/api/me`, `/api/auth/*`), o preview para na tela de login: dá para testar manifest, service worker, instalação e a tela "Sem conexão". O toast "Sem conexão" e os botões desabilitados offline não dependem do service worker e podem ser testados no `pnpm dev`, com os mocks.
- **Manifest:** `name` e `short_name` "Expensa", `lang: "pt-BR"`, `start_url: "/app"`, `display: "standalone"`, `background_color` e `theme_color` com o valor do token `paper`. O manifest não lê variáveis CSS, então os valores são copiados do design-tokens.md. Se o token mudar, atualize os dois.
- **Ícones** gerados com `pnpm gerar-icones-pwa` (`pwa-assets.config.ts`, a partir de `public/favicon.svg`): 192×192 e 512×512 em PNG, a versão `maskable` de 512×512 e o `apple-touch-icon` de 180×180, os dois últimos com fundo `ink` de ponta a ponta e as barras dentro da zona segura central (80%). Os PNGs ficam versionados em `public/`.
- **Cache:** o service worker guarda só o app (HTML, JS, CSS, fontes e ícones). **Nunca guarde em cache as respostas de `/api/*`**: elas são autenticadas por cookie, mudam a cada lançamento e não podem vazar entre contas no mesmo aparelho. Na configuração do Workbox, coloque `/api/` no `navigateFallbackDenylist` e não crie `runtimeCaching` para a API.
- **Offline básico:** sem rede, o app abre (o shell vem do cache) e:
  - se ainda não sabe quem está logado, os guards mostram a `TelaSemConexao`, que segue sozinha quando a rede volta;
  - dentro do app, o `AvisoDeConexao` (montado em `app-providers.tsx`) mostra um toast fixo "Sem conexão"; as buscas ficam pausadas (`networkMode: "online"`, o padrão das queries) e recomeçam sozinhas;
  - as mutations usam `networkMode: "always"` (`utils/query-client.ts`): offline, falham na hora com "Sem conexão com o servidor" em vez de ficarem pausadas;
  - `utils/query-client.ts` lê `navigator.onLine` ao iniciar, porque o TanStack Query supõe rede até receber um evento `offline`.
  Não há fila para registrar despesas offline na fase 1, porque o registro depende da IA no servidor: o botão de gravar fica desabilitado offline (A4), assim como salvar as metas (A5). Telas novas que gravam algo devem fazer o mesmo com `useOnline()`.
- **Atualização:** `registerType: "prompt"`. O `AvisoDeAtualizacao` (só no build de produção) registra o service worker, confere a cada hora se há versão nova e mostra um toast do Sonner ("Nova versão disponível" + "Atualizar"), em vez de recarregar a página sozinho no meio de uma gravação.
- **Nginx (a configurar no deploy; ainda não há configuração do frontend no repositório):** `index.html`, `sw.js` e `manifest.webmanifest` sem cache (`Cache-Control: no-cache`). Os arquivos com hash em `/assets/` podem ter cache longo. As rotas do React precisam de fallback para `index.html`. Não sirva `mockServiceWorker.js` em produção (o Vite copia tudo de `public/` para o `dist/`; o PWA já o deixa fora do cache).
- **Como verificar:** no Chrome, DevTools → Application (Manifest, Service workers, e Offline em Network). Teste também a instalação de verdade no Android (Chrome) e no iPhone (Safari → Compartilhar → Adicionar à Tela de Início).
