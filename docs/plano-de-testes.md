# Plano de testes ponta a ponta (Playwright)

Os testes abrem o app num navegador de verdade e usam a API simulada (MSW). Não precisam do backend.

## Como rodar

Em `fontes/frontend`:

```bash
pnpm install
pnpm exec playwright install chromium webkit   # uma vez por máquina
pnpm test:e2e                                  # todos os testes
pnpm test:e2e --project=web                    # só um formato: web, android ou iphone
pnpm test:e2e:ui                               # interface para ver e depurar
```

O CI roda só o projeto `web` (`pnpm test:e2e --project=web`), para ser mais rápido. Os formatos `android` e `iphone` (layout de celular, WebKit) ficam por sua conta, localmente: rode `pnpm test:e2e` inteiro antes de abrir PR que mexe em layout, navegação ou telas.

No Linux, o WebKit (projeto `iphone`) pode pedir bibliotecas do sistema: `sudo pnpm exec playwright install-deps webkit`.

O Playwright sobe o próprio servidor na porta 5174. O relatório fica em `playwright-report/`.

### Contra a API real

`pnpm test:e2e:real` testa front e backend juntos, sem mock, só no Chromium: login, cadastro e logout (`auth.spec.ts`), o contrato das respostas contra os schemas Zod (`contrato.spec.ts`), Início, Despesas e Relatórios (`leitura.spec.ts`) e Orçamento (`orcamento.spec.ts`). Precisa do compose completo no ar (`docker compose --profile completo up -d --build`, na raiz) e apaga do banco as contas e os dados que cria. Detalhes em [fontes/frontend/e2e-real/README.md](../fontes/frontend/e2e-real/README.md). No CI, o workflow `testes-e2e-real.yml` sobe o compose e roda esses testes em toda PR que mexe em `fontes/frontend`, `fontes/backend` ou no `docker-compose.yaml`.

No GitHub, o workflow `testes-frontend` roda tudo isso nos PRs que mexem no frontend. Se falhar, baixe o artefato `relatorio-playwright` na página da execução.

## Formatos

| Projeto | Aparelho emulado | Layout do app |
|---|---|---|
| `web` | Desktop Chrome | web |
| `android` | Pixel 7 | celular |
| `iphone` | iPhone 15 (WebKit) | celular |

Emulação não substitui um aparelho real, principalmente no iPhone.

## Regras para escrever testes

- Um arquivo por fluxo em `fontes/frontend/e2e/`, com nome em kebab-case e final `.spec.ts`.
- Localize elementos pelo que a pessoa vê: papel, rótulo e texto. Evite classes CSS.
- Não use espera fixa (`waitForTimeout`). Use `expect(...)`, que espera sozinho.
- Antes de interagir, espere os dados carregarem. A linha "Carregando…" pode contar como resultado.
- Cada teste começa limpo. Os dados do mock ficam na página: **recarregar (`page.goto`) apaga o que o teste criou**. Depois de gravar algo, navegue clicando.
- O mock começa logado. Para testar deslogado, use `comecarDeslogado`, de `e2e/sessao.ts`.
- O mês atual muda os dados de exemplo. Se um teste depender de valores ou datas, fixe o relógio com `page.clock`.
- Para varrer uma tela nova com o axe, acrescente a rota em `acessibilidade.spec.ts`. A varredura só vale com a tela carregada: espere o `aria-busy` sumir.
- Quando web e celular tiverem passos diferentes, use `isMobile` no teste, ou separe em dois testes.

## Etapas

Comece pela etapa 1 e só avance com a anterior passando nos três formatos.

| Etapa | Arquivo | O que verificar | Situação |
|---|---|---|---|
| 0 | | Instalação e configuração | Feita |
| 1 | `entrar.spec.ts` | Rota protegida, campos vazios, foco no primeiro erro, cancelar a saída. Senha errada, volta à tela pedida e logout passaram para `e2e-real/auth.spec.ts` | Feita (web, android e iphone) |
| 1 | `criar-conta.spec.ts` | Campos vazios, senha curta, foco no primeiro erro. Cadastro com sucesso e e-mail já cadastrado passaram para `e2e-real/auth.spec.ts` | Feita (web, android e iphone) |
| 2 | `navegacao.spec.ts` | Barra inferior no celular, menu lateral na web, tela cheia na gravação, página não encontrada | Feita (web, android e iphone) |
| 3 | `inicio.spec.ts` | Total do mês e limite, últimas despesas, filtro por categoria, busca, atalhos, mês vazio | Feita (web, android e iphone) |
| 3 | `despesas.spec.ts` | Lista no celular e tabela na web, busca, filtros, troca de mês, CSV, estados vazios | Feita (web, android e iphone) |
| 4 | `registrar-por-voz.spec.ts` | Gravar, revisar, salvar, descartar, validação, atalho Espaço, microfone bloqueado, sem suporte, sem conexão | Feita em web e android; no iphone, só sem suporte e sem conexão |
| 5 | `orcamento.spec.ts` | Uso da meta e das categorias, salvar, cancelar, valor inválido, mês sem meta, copiar mês anterior, link do Início | Feita (web, android e iphone) |
| 6 | `erros-da-api.spec.ts` | Falha ao carregar e ao salvar, sessão expirada, login sem rede e com muitas tentativas, erro da IA | Feita (web, android e iphone; erro da IA só em web e android) |
| 7 | `.github/workflows/testes-frontend.yml` | Lint, build e testes a cada PR que mexe no frontend | Feita (primeira execução no GitHub aprovada) |
| 9 | `estrutura.spec.ts` | Acessibilidade (B6): título da aba, um só `<main>` e um só `<h1>` em cada rota, e ordem dos cabeçalhos (primeiro é o `<h1>`, nenhum nível pulado) | Feita (web, android e iphone; Confirmar e Despesa registrada só no celular) |
| 9 | `teclado.spec.ts` | Acessibilidade (B6): Esc e foco no diálogo Ajustar metas, Tab preso ao diálogo, foco no título ao trocar de tela, ordem do Tab em Entrar | Feita (web, android e iphone) |
| 9 | `acessibilidade.spec.ts` | Acessibilidade (B6): varredura do axe (WCAG 2.2 A e AA) em cada rota, no diálogo Ajustar metas e em Entrar com erro | Feita (web, android e iphone; Confirmar e Despesa registrada só no celular) |
| 8 | `relatorios.spec.ts` | Relatórios (B5): total e comparação, gastos por dia e por categoria, insight, troca de mês, mês vazio, CSV, falha ao carregar | Feita (web, android e iphone; gráfico do Início só na web) |

### Pontos a investigar

- **Voz no iPhone:** web e android gravam com o microfone falso do Chromium (`MICROFONE_FALSO` no `playwright.config.ts`). O WebKit do Playwright no Linux não tem `MediaRecorder`, então a gravação no iPhone precisa de teste manual num aparelho real.
- **Erros da API:** `e2e/mock-da-api.ts` troca a resposta de uma rota durante o teste (`simularResposta`) e desfaz (`restaurarMock`). Falta testar a falha do `/me` na abertura do app, que acontece antes de dar para trocar o mock.
- **PWA (A6):** o service worker só roda no build e o MSW só em `pnpm dev`, então não conflitam. A suíte passou depois do merge da A6 (#45).
- **Axe:** acha só uma parte dos problemas de acessibilidade. Não mede ordem de leitura, anúncio do leitor de tela nem zoom: isso fica no roteiro manual de `docs/plano-de-acessibilidade.md`.

## Etapa 8: Relatórios (B5)

Relógio fixo em 20/03/2026, como nos outros testes de dados. Os casos valem para web, android e iphone.

| Ordem | Caso | Como preparar | O que verificar |
|---|---|---|---|
| 8.1 | Mês atual | Abrir `/app/relatorios` | Total R$ 2.240,62, "5% acima de fevereiro", média R$ 112; na web, "27 lançamentos" |
| 8.2 | Gastos por dia e por categoria | Mesmo mês | Sete dias de segunda a domingo; cinco categorias da maior para a menor; cada uma das duas listas soma o total |
| 8.3 | Insight | Mesmo mês | "Mercado subiu 25%"; 18 despesas por voz, 15 em menos de 8 segundos |
| 8.4 | Trocar de mês | Escolher fevereiro no campo "Mês" | Total R$ 3.026,07, "Transporte subiu 56%", "em fevereiro", `?mes=2026-02` na URL; recarregar mantém o mês |
| 8.5 | Sem mês anterior | `?mes=2026-01` | "Alimentação foi 43% dos gastos" e nenhuma comparação |
| 8.6 | Mês antigo vazio | `?mes=2020-01` | "Nenhuma despesa em janeiro.", exportar desabilitado, sem atalho para registrar |
| 8.7 | Mês atual vazio | Abrir 2020-01, simular lista vazia e escolher março no campo | Aviso e link "Falar uma despesa", que leva à gravação |
| 8.7b | Mês vazio depois de mês com gastos | `?mes=2026-04` | "100% abaixo de março" junto de "Nenhuma despesa em abril." (comportamento aprovado) |
| 8.8 | CSV | Mês atual | Arquivo `despesas-2026-03.csv` com cabeçalho e 27 linhas |
| 8.9 | Falha ao carregar (em `erros-da-api.spec.ts`) | Simular erro em `/transacoes` | "Não foi possível carregar os relatórios"; "Tentar de novo" recupera |
| 8.10 | Gráfico do Início (em `inicio.spec.ts`, só web) | Mês atual | Os sete totais por dia. A B5 moveu esse gráfico para um componente compartilhado e nenhum teste o confere |

Cuidados ao escrever:

- A comparação e o insight só aparecem depois que o mês anterior carrega. No 8.5, espere o insight **antes** de afirmar que não há comparação, senão o teste passa sem provar nada.
- Escolha o mês pelo valor (`selectOption("2026-02")`): o texto da opção muda entre web e celular.
- O botão de exportar é "Exportar CSV" na web e "Exportar despesas do mês em CSV" no celular.

Fora desta etapa:

- As outras frases do insight ("caiu", "mais que dobrou", nenhuma despesa por voz, singular) não aparecem com os dados de exemplo. São funções puras em `utils/insight-do-mes.ts`, melhor cobertas por testes unitários (Vitest, ver abaixo).
- A falha só do mês anterior (a comparação some e a tela continua) precisa que `simularResposta` diferencie o mês pedido. Fica para quando houver necessidade.

## Defeitos encontrados

Todos corrigidos.

| Onde | Defeito | Correção | Teste |
|---|---|---|---|
| Entrar e Criar conta | No primeiro envio com erro, o foco ficava no botão. | `flushSync` marca o `aria-invalid` antes de procurar o campo. | `entrar.spec.ts` e `criar-conta.spec.ts` |
| Gravação no celular (`/app/registrar`, `/confirmar`, `/sucesso`) | Um `<main>` dentro do `<main>` do `AppShell`. | As três telas usam `<div>`. | `registrar-por-voz.spec.ts` |
| Início | Com `/orcamento` falhando ou carregando, aparecia "Sem limite para este mês". | Carregando mostra um esqueleto; a falha avisa e oferece "Tentar de novo" e "Ver orçamento". | `erros-da-api.spec.ts` |

## Testes unitários (Vitest)

`pnpm test` roda os testes das funções puras de `src/utils/`: contas do orçamento e das despesas, insight, CSV, formatadores e leitura de formulários. Cada arquivo `*.test.ts` fica ao lado do que testa, e as despesas de exemplo vêm de `utils/dados-de-teste.ts`. O fuso é fixo em `America/Sao_Paulo`. Tela se testa no Playwright; conta com muitos casos, no Vitest.

Os testes acharam um defeito no CSV, já corrigido: um texto como `-1+1` não era neutralizado e o Excel o lia como fórmula. Agora só um número inteiro ou decimal passa sem o apóstrofo.

## O que estes testes não cobrem

Como a API é simulada, eles não provam que o backend cumpre o contrato nem que um usuário não acessa dados de outro. Isso fica nos testes do backend.
