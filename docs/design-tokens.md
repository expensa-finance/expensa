# Tokens de design do Expensa

Extraídos de `expensa_project.pen` (página "Registro de despesas por voz"). Fonte de verdade do visual. Se o design mudar, reextrair do `.pen`.

## Cores (variáveis do arquivo)

| Variável | Valor | Uso |
|---|---|---|
| `paper` | `#F2F2F0` | fundo das telas claras |
| `card` | `#FFFFFF` | cartões |
| `tint` | `#F0F1ED` | fundos suaves (ícones, linhas de resumo) |
| `line` | `#E3E4E0` | bordas e divisores |
| `ink` | `#101311` | fundo de botão escuro, cartões escuros |
| `inkSoft` | `#1E2422` | variação do `ink` |
| `text-primary` | `#101311` | texto principal |
| `text-secondary` | `#636A66` | texto secundário |
| `text-tertiary` | `#A8AEAA` | só ícones decorativos (contraste 1,9 a 2,3 não serve para texto; texto de apoio e placeholders usam `text-secondary`) |
| `accent` | `#17624B` | verde de ação (botões, item ativo, barras) |
| `accent-soft` | `#DCEDE4` | fundo do item ativo, chips suaves |
| `dark` | `#0C1411` | fundo das telas de login e cartões escuros |
| `dark-soft` | `#1B2622` | campos e cartões sobre o fundo escuro |
| `on-dark-soft` | `#93A09A` | texto secundário sobre o escuro |
| `mint` | `#6FD9AE` | destaques e waveform sobre o escuro |
| `focus` | `#2E8B6A` | anel de foco do teclado (não vem do design; criado na B6, 3:1 ou mais em fundos claros e escuros) |

## Cores usadas direto nos nós, sem variável

Sugestão: criar variáveis para as que se repetem muito.

| Valor | Usos | Sugestão de nome |
|---|---|---|
| `#4FAE8B` | 63 | `mint-mid` (waveform, barras) |
| `#EDEEE9` | 10 | `tint-strong` |
| `#7E8B85` | 34 | `on-dark-muted` (no código é `#808D87`: o do design dá 4,39 sobre `dark-soft`, abaixo de 4,5; o novo dá 4,51 e continua mais escuro que `on-dark-soft`) |
| `#D6DEDA`, `#E7EFEB` | 45 | `on-dark`, `on-dark-strong` (texto claro sobre escuro) |
| `#FFFFFF0F`, `#FFFFFF14`, `#FFFFFF1A` | bordas e fundos translúcidos sobre o escuro | `white-6`, `white-8`, `white-10` |
| `#4285F4` | ícone do Google | só se o login com Google entrar |

## Estado de erro (provisório)

O design não define cor de erro. Valores provisórios, criados na A3, a confirmar com o design:

| Token | Valor | Uso |
|---|---|---|
| `--color-danger` | `#B3261E` | borda e mensagem de erro em fundo claro |
| `--color-danger-on-dark` | `#FF9A8F` | borda e mensagem de erro em fundo escuro |

## Tipografia

| Família | Pesos | Uso |
|---|---|---|
| **Space Grotesk** | 500, 600 | títulos e saudações (tamanhos de 20 a 62, `letterSpacing` negativo, de -0.4 a -2.2) |
| **Inter** | 400, 500, 600, 700 | corpo, rótulos, botões |
| **IBM Plex Mono** | 400, 500 | valores em R$, tempos, rótulos de dados |

Tamanhos mais comuns do corpo: 10, 10.5, 11, 11.5, 12, 12.5, 13, 13.5, 14, 15 px. Rótulos em caixa-alta usam peso 600, 10–11 px e `letterSpacing` de 1 a 1.8.

## Raios

`cornerRadius` mais frequentes: **10** (23x), **14** (20x), **12** (36x), **11** (12x), **18/20** (10x cada), **22** (16x) e **9999** (pílulas, 343x). Cartões grandes ficam entre 22 e 28; campos e botões, entre 10 e 14.

## Bordas e efeitos

- Borda padrão: `1px` na cor `line`. Sobre o escuro: `#FFFFFF1A` ou `#FFFFFF14`.
- Desfoque de fundo (`background_blur`, raio 24): barra inferior e cartões translúcidos.
- Sombra com brilho menta: `y 8–10`, `blur 32–34`, cor `#6FD9AE40` / `#6FD9AE59` (botão de gravar).

## Como virar código

Implementado em `fontes/frontend/src/index.css` (`@theme` do Tailwind 4, tarefa A1). Fontes self-hosted via `@fontsource`.

| Design | Token Tailwind | Exemplo de classe |
|---|---|---|
| `paper`, `card`, `tint`, `line` | `--color-paper`, `-card`, `-tint`, `-line` | `bg-paper`, `border-line` |
| `text-primary` / `text-secondary` / `text-tertiary` | `--color-text-primary` / `-text-secondary` / `-text-tertiary` | `text-text-primary`, `text-text-secondary` |
| `ink`, `inkSoft` | `--color-ink`, `-ink-soft` | `bg-ink` |
| `accent`, `accent-soft` | `--color-accent`, `-accent-soft` | `bg-accent` |
| `dark`, `dark-soft` | `--color-dark`, `-dark-soft` | `bg-dark` |
| `on-dark-soft` + extras | `--color-on-dark`, `-on-dark-strong`, `-on-dark-soft`, `-on-dark-muted` | `text-on-dark-soft` |
| `mint` + `#4FAE8B` | `--color-mint`, `-mint-mid` | `text-mint` |
| `#EDEEE9` | `--color-tint-strong` | `bg-tint-strong` |
| Space Grotesk / Inter / IBM Plex Mono | `--font-display` / `-sans` / `-mono` | `font-display`, `font-mono` |
| Raios 10 / 12 / 14 / 18 / 22 / 28 | `--radius-field` / `-box` / `-control` / `-cta` / `-card` / `-panel` | `rounded-card` |
| Sombras com brilho menta | `--shadow-mint-glow`, `-mint-glow-strong` | `shadow-mint-glow` |

Regra: nome do token = nome da variável do design em kebab-case. Áreas seguras do celular: `pt-safe` e `pb-safe` (utilitários em `index.css`). Pílulas usam `rounded-full`. Translúcidos sobre o escuro usam a opacidade do Tailwind (`border-white/10`, `bg-white/6`).
