# Expensa: tarefas do frontend

Acompanhamento do desenvolvimento da interface a partir do Figma
([Expensa – Interfaces](https://www.figma.com/design/kRLGJIgqPoAXfBTc25fPVZ/Expensa-%E2%80%93-Interfaces)).
O código fica em `fontes/frontend`.

## Como usar

- **Status:** `A fazer` · `Em andamento` · `Em revisão` · `Feito` · `Bloqueado`.
- Quem pega uma tarefa escreve o próprio nome em **Responsável** e muda o status para `Em andamento`, **no primeiro commit da branch** `feat/<id>-<slug>` (exemplo: `feat/a3-telas-de-auth`).
- Ao abrir o PR, status `Em revisão` e número do PR. Ao fazer o merge, status `Feito`, e **Feito por / data** com o nome e a data (`AAAA-MM-DD`).
- Quem terminar antes pode pegar tarefas da outra coluna, desde que a linha esteja `A fazer` e as dependências `Feito`.
- Conflito neste arquivo: mantenha as duas linhas alteradas.
- Responsáveis: `Arthur` (coluna A) e `Luca` (coluna B). Na fase 4 os dois trocaram: a A6 ficou com o Luca e a B6 com o Arthur.

## Fase 0: pendências antes de codar

| ID | Tarefa | Responsável | Status | PR | Feito por / data | Depende de |
|---|---|---|---|---|---|---|
| 0.1 | Extrair tokens do design (cores, fontes, raios, sombras). Feito a partir do `expensa_project.pen`; ver [design-tokens.md](design-tokens.md). | Claude | Feito | | Claude, 2026-12-05 | |
| 0.2 | Ver os frames "Despesa Salva" (mobile) e "App Web · Criar Conta". Vistos pelo `expensa_project.pen`. | Claude | Feito | | Claude, 2026-12-05 | |
| 0.3 | Exportar logo (Marca Expensa) em SVG para `src/assets`: `expensa-icone.svg` (96x96) e `expensa-logo.svg` (ícone + palavra, 122x30) | Claude | Feito | | Claude, 2026-12-05 | |

## Fase 1: fundação

| ID | Tarefa | Responsável | Status | PR | Feito por / data | Depende de |
|---|---|---|---|---|---|---|
| A1 | Tokens no `@theme` do Tailwind (`index.css`), fontes, logo | Arthur | Feito | [#12](https://github.com/expensa-finance/expensa/pull/12) | Arthur, 2026-12-05 | 0.1, 0.3 |
| A2 | Componentes `components/ui`: Button, Input, Chip, Card, ProgressBar, Badge, Money, Waveform | Arthur | Feito | [#15](https://github.com/expensa-finance/expensa/pull/15) | Arthur, 2026-12-05 | A1 |
| B1 | `AppShell` (sidebar na web, barra inferior no mobile), `AuthLayout`, rotas e guard em `router.tsx` | Luca | Feito | [#20](https://github.com/expensa-finance/expensa/pull/20) | Luca, 2026-12-05 | A1 |
| B2 | `utils/api.ts` com cookie de sessão e CSRF, formatadores BRL e datas pt-BR, mocks (MSW) e schemas Zod base | Luca | Feito | [#14](https://github.com/expensa-finance/expensa/pull/14) | Luca, 2026-12-05 | |

## Fase 2: entrada e voz

| ID | Tarefa | Responsável | Status | PR | Feito por / data | Depende de |
|---|---|---|---|---|---|---|
| A3 | Telas Entrar e Criar Conta (mobile e web), só e-mail e senha | Arthur | Feito | [#30](https://github.com/expensa-finance/expensa/pull/30) | Arthur, 2026-12-05 | A2, B1, B2 |
| A4 | Registrar por voz: gravador (`MediaRecorder`), waveform, rascunho, Confirmar despesa, Despesa salva | Arthur | Feito | [#37](https://github.com/expensa-finance/expensa/pull/37) | Arthur, 2026-12-07 | A2, B1, B2 |
| B3 | Início (mobile) / Visão geral (web) | Luca | Feito | [#33](https://github.com/expensa-finance/expensa/pull/33) | Luca, 2026-12-06 | A2, B1, B2 |
| B4 | Despesas: lista mobile, tabela web, filtros, busca | Luca | Feito | [#34](https://github.com/expensa-finance/expensa/pull/34) | Luca, 2026-12-06 | A2, B1, B2 |

## Fase 3: análises

| ID | Tarefa | Responsável | Status | PR | Feito por / data | Depende de |
|---|---|---|---|---|---|---|
| A5 | Orçamento: meta global e limites por categoria | Arthur | Feito | [#39](https://github.com/expensa-finance/expensa/pull/39) | Arthur, 2026-12-07 | A2, A4, B1, B2 |
| B5 | Relatórios: gastos por dia, por categoria, insight | Luca | Feito | [#41](https://github.com/expensa-finance/expensa/pull/41) | Luca, 2026-12-07 | A2, B1, B2 |

## Fase 4: acabamento

| ID | Tarefa | Responsável | Status | PR | Feito por / data | Depende de |
|---|---|---|---|---|---|---|
| A6 | PWA (manifest, ícones, offline básico) e estados de erro, vazio e carregando | Luca | Feito | [#45](https://github.com/expensa-finance/expensa/pull/45) | Luca, 2026-12-08 | Fase 3 |
| B6 | Acessibilidade, testes (Vitest e Playwright) e revisão visual contra o Figma. A troca dos mocks pela API real saiu daqui e segue o plano da Fase 5 | Arthur | Feito | [#40](https://github.com/expensa-finance/expensa/pull/40), [#46](https://github.com/expensa-finance/expensa/pull/46), [#49](https://github.com/expensa-finance/expensa/pull/49), [#65](https://github.com/expensa-finance/expensa/pull/65) | Arthur, 2026-12-10 | Fase 3 |

## Fase 5: integração com a API real

Plano e divisão em [fontes/backend/PLAN.md](../fontes/backend/PLAN.md). O backend das fases 0 a 4 está pronto; aqui o trabalho é ligar cada tela à API (`VITE_API_MOCK=false`), achar diferenças de contrato e cobrir o fluxo com o e2e real (`pnpm test:e2e:real`, ver [plano-de-testes.md](plano-de-testes.md)). Branches `feat/integra-<tela>`.

| ID | Tarefa | Responsável | Status | PR | Feito por / data | Depende de |
|---|---|---|---|---|---|---|
| I1 | Auth: Entrar, Criar conta, sair e `GET /api/me`, com e2e real, correção do CSRF no logout e CI do e2e real | Arthur | Feito | [#76](https://github.com/expensa-finance/expensa/pull/76), [#77](https://github.com/expensa-finance/expensa/pull/77) | Arthur, 2026-12-10 | A6, B6 |
| I2 | Início, Despesas e Relatórios: `GET /api/categorias`, `GET /api/transacoes` (mês, categoria, busca) e `GET /api/transacoes/{id}`, com e2e real (`contrato.spec.ts` e `leitura.spec.ts`) | Arthur | Feito | [#79](https://github.com/expensa-finance/expensa/pull/79) | Arthur, 2026-12-10 | I1 |
| I3 | Orçamento: `GET` e `PUT /api/orcamento`, barra de limite do Início e erros por campo, com e2e real (`orcamento.spec.ts`) | Arthur | Feito | [#79](https://github.com/expensa-finance/expensa/pull/79) | Arthur, 2026-12-10 | I1 |
| I4 | Registrar por voz no front (`POST /api/mensagens`, polling, confirmar e descartar rascunho), primeiro com o `ProcessadorFalso`; depois com a IA do worker | Isaac | Feito | [#82](https://github.com/expensa-finance/expensa/pull/82) | Isaac, 2026-12-10 | I1 |

## Decisões e pendências

- **Login com Google:** fora por ora. O backend planejado só tem e-mail e senha com sessão por cookie.
- **Landing page ("Site Expensa"):** fora da fase 1. Confirmar se entra depois.
- **Chat x voz:** o `ARCHITECTURE.md` fala em chat; o Figma mostra o fluxo de voz, rascunho e confirmação. Vale o Figma.
- **API:** mockada com MSW em `src/mocks/` até o backend ter os endpoints. O contrato proposto pelo front está em [src/mocks/README.md](../fontes/frontend/src/mocks/README.md). Validar com o backend:
  - rotas de autenticação: `POST /api/auth/login`, `/api/auth/cadastro` e `/api/auth/logout`;
  - a transação ganha `formaPagamento`, `conta`, `dataHora` (data **com hora**: o design mostra "Hoje, 08:12") e `duracaoAudioSegundos`, campos que ainda não estão no modelo do `ARCHITECTURE.md`;
  - erros no formato ProblemDetail do Spring (`detail`), com os erros de validação em `erros: { campo: mensagem }`;
  - CSRF para SPA: o Spring precisa gravar o cookie `XSRF-TOKEN` já na primeira resposta (por exemplo, em `GET /api/me`) e aceitar o valor cru no header `X-XSRF-TOKEN`, como faz o `csrf.spa()` do Spring Security.
- **Figma:** o plano Starter tem limite de chamadas do MCP. Se esgotar, exportar os frames em PNG para `docs/design/`.
- **Estado de erro (provisório, A3; a A5 usa as mesmas cores no limite estourado: barra, pílula e texto):** o design não tem cor de erro. Foram criados `--color-danger` (`#B3261E`, fundo claro) e `--color-danger-on-dark` (`#FF9A8F`, fundo escuro), usados pelo `Input` (borda e mensagem, com `role="alert"` e `aria-invalid`) e pelos formulários de auth. Confirmar os valores com o design e checar o contraste; também falta definir toasts de erro.
- **Telas de auth (A3):** usam o `AuthLayout` e os guards da B1; depois do login ou cadastro, o `RotaVisitante` redireciona para `/app` ou para a tela pedida. Textos, rótulos, botão de voltar (Criar conta, celular) e proporção da web conferidos com os frames do Figma. Ficam de fora, por escopo da fase 1, "Continuar com Google" e "Esqueci a senha".
- **Estado de foco (decidido na B6, pendente de confirmar com o design):** o design não define foco. Campos com `focus-within:border-mint` (escuro) ou `border-accent` (claro); botões, chips e links com `outline-2 outline-offset-2 outline-focus`. O token `--color-focus` (`#2E8B6A`) tem de 3,7 a 4,5 de contraste nos fundos claros e escuros; o `mint-mid` antigo não passava de 3:1 em fundo claro. Também na B6, `text-tertiary` saiu dos textos e placeholders (contraste de 1,9 a 2,3) e ficou só nos ícones decorativos. As duas mudanças alteram o visual em relação ao Figma e pedem a confirmação do design.
- **Início / Visão geral (B3):**
  - O limite do mês ("limite R$ 3.000") vem de uma rota nova, `GET /api/orcamento?mes=AAAA-MM` → `{ mes, limite }`, com `limite` nulo quando não houver (aí a tela mostra "Definir limite", que leva para `/app/orcamento`). A A5 acrescenta os limites por categoria nessa mesma resposta. Validar com o backend.
  - "12% vs. fev" compara com o mês anterior **até o mesmo dia** quando o mês é o atual, para não comparar meio mês com um mês inteiro. Sem gastos no período anterior, a pílula some.
  - "Tempo poupado" é uma estimativa: para cada despesa por voz, 30 s (tempo estimado para digitar à mão) menos a duração do áudio (`SEGUNDOS_POR_LANCAMENTO_MANUAL` em `utils/resumo-despesas.ts`). Confirmar a regra com o produto.
  - O painel de voz da Visão geral aparece em repouso, com um exemplo de frase e o botão "Falar despesa": a gravação ao vivo é da A4, em `/app/registrar`.
  - Os ícones seguem a categoria (`utils/categoria-icones.ts`). Onde o design usa ícone por estabelecimento (padaria com `coffee`, posto com `fuel`), vale o da categoria, porque a API não informa o tipo de estabelecimento.
  - O sino de notificações do cabeçalho (celular) ficou de fora: não há notificações na fase 1.
  - O mês escolhido fica na URL (`?mes=AAAA-MM`) e vai junto para Despesas; a busca da Visão geral leva para Despesas com `?busca=`.
- **Despesas (B4):**
  - A tela busca o mês inteiro (`GET /api/transacoes?mes=`) e aplica categoria, forma de pagamento e busca no navegador: responde na hora e os contadores dos chips ("Alimentação (9)") saem da mesma lista. Se os meses ficarem grandes, os filtros podem ir para a API (`categoriaId` e `busca` já estão no contrato).
  - Os filtros ficam na URL (`?categoria=1&pagamento=PIX&busca=uber`), junto com o `?mes=`.
  - A busca acha pelo estabelecimento (sem diferenciar acento) ou pelo valor ("214,36", "214.36", "R$ 150").
  - "Exportar CSV" baixa o que está na tabela (com os filtros), no formato do Excel em português: separador `;`, vírgula decimal e BOM. Textos que começam com `=`, `+`, `-` ou `@` ganham um `'` na frente, para não virarem fórmula.
  - No celular, o botão de filtros (ao lado do mês) abre os chips de forma de pagamento, e a lupa abre o campo de busca; fechar a busca limpa o texto.
  - Os indicadores (total, lançamentos, ticket médio, maior gasto) são do mês inteiro, sem os filtros; o rodapé do celular troca "Total do mês" por "Total filtrado" quando há filtro.
- **Relatórios (B5):**
  - O Figma só tem a versão do celular. Na web, as mesmas peças entram no cabeçalho e no grid das outras telas (total e gastos por dia à esquerda; categorias e insight à direita). Confirmar com o design.
  - "Por categoria" lista **todas** as categorias do mês (o frame mostra 4), para as barras somarem o total. A barra é a fatia de cada categoria no total; a maior fica em verde.
  - "Gastos por dia" é o total por dia da semana (o mesmo gráfico do Início, agora em `components/despesas/barras-da-semana.tsx`); "média R$ 61" é a média diária do mês.
  - O período abaixo do título é um seletor de mês discreto ("Março de 2025 ⌄"), com o mês na URL (`?mes=`), como em Início e Despesas.
  - O botão verde do cabeçalho (ícone `arrow-up-right` no design) baixa o CSV do mês, no mesmo formato de Despesas. Na web vira "Exportar CSV".
  - **Insight** (calculado no navegador, `utils/insight-do-mes.ts`): o título é a categoria que mais mudou em reais em relação ao mês anterior, comparando até o mesmo dia ("Alimentação caiu 8%"; mudanças abaixo de 5% são ignoradas; acima de 100% vira "mais que dobrou"). Sem comparação possível, mostra a maior fatia ("Alimentação foi 38% dos gastos"). O texto conta as despesas por voz e quantas tiveram áudio de menos de 8 s. O design diz "Comida fora de casa"; a tela usa o nome da categoria. Confirmar as regras com o produto; um insight gerado pela IA no backend pode substituir esse depois.
  - A pílula de variação usa menta quando o gasto caiu e cinza quando subiu (o design só mostra a queda).
- **PWA e offline (A6):**
  - `vite-plugin-pwa` com `registerType: "prompt"`: versão nova aparece num toast "Nova versão disponível" com "Atualizar". O service worker só existe no build (`pnpm build` + `pnpm preview`); em `pnpm dev` quem roda é o do MSW. O build não tem mocks: para testar no preview, suba o banco (`docker compose up -d` na raiz) e a API (`./mvnw spring-boot:run` em `fontes/backend`). O backend já tem auth e o login e o cadastro foram conferidos contra ele (`feat/integra-auth`).
  - O cache guarda só o app (18 arquivos, ~930 KB: HTML, JS, CSS, ícones e as fontes em alfabeto latino). Nenhuma resposta de `/api/*` vai para o cache, e `/api/` fica fora do fallback de navegação.
  - Ícones gerados de `public/favicon.svg` (`pnpm gerar-icones-pwa`). Maskable e apple-touch-icon com fundo `ink` de ponta a ponta. Testar a instalação de verdade no Android e no iPhone (ainda não testado em aparelho).
  - Sem rede: tela "Sem conexão" quando o app abre offline e ainda não sabe quem está logado (segue sozinha quando a rede volta); dentro do app, toast fixo "Sem conexão" e buscas pausadas, que recomeçam sozinhas. Formulários (login, metas, confirmar despesa) passaram a falhar na hora offline, com "Sem conexão com o servidor", em vez de ficarem travados (`networkMode: "always"` nas mutations).
  - Estados de carregando, erro e vazio: revisados em todas as telas (Início, Despesas, Relatórios, Orçamento, Registrar, Confirmar, Despesa salva). Já existiam; a A6 acrescentou só o caso sem conexão.
  - **Deploy (pendente, fora do repositório):** o Nginx precisa servir `index.html`, `sw.js` e `manifest.webmanifest` com `Cache-Control: no-cache`, ter fallback das rotas para `index.html` e não servir `mockServiceWorker.js` (o Vite o copia para o `dist/`). Ver seção 9 do CLAUDE.md do frontend.
- **Registrar por voz (A4):**
  - **Web x celular:** no celular são três telas (`/app/registrar`, `/confirmar`, `/sucesso`). Na web, gravar, revisar e confirmar acontecem no mesmo painel de `/app/registrar`, sem trocar de rota; ao confirmar, um toast avisa que a despesa foi salva.
  - **Id na URL:** a tela de confirmar usa `?mensagem=<id>`, para o recarregar da página não perder o rascunho. O id não é segredo e não é falha por si só: a proteção é o **backend** responder só ao dono. `GET /api/mensagens/{id}` e `/api/rascunhos/{id}/*` devem filtrar por `usuario_id` da sessão e devolver **404** (não 403) para mensagem de outra pessoa, para não revelar que o id existe (IDOR). Na URL vai só o id, nunca valor, transcrição ou descrição.
  - **Só mock por enquanto:** a A4 usa os handlers do MSW. A lista do que muda ao integrar com o backend está em [src/mocks/README.md](../fontes/frontend/src/mocks/README.md), na seção "Do mock para o backend".
  - **Safari no iPhone e HTTPS:** o microfone só funciona em HTTPS ou `localhost`. O IP da rede local (`http://192.168.x.x:5173`) **não** serve: o navegador esconde o microfone. Para testar no iPhone, use um túnel HTTPS (por exemplo `cloudflared tunnel --url http://localhost:5173` ou `ngrok http 5173`). O Safari não grava `audio/webm`; o app usa `audio/mp4` nesse caso.
  - **Formatos de áudio no backend:** a API precisa aceitar `audio/webm` (Chrome, Firefox, Edge, Android) **e** `audio/mp4` (Safari/iPhone), além de `audio/ogg`. Detectar pelo conteúdo (magic bytes), não pelo `Content-Type` enviado. Se o backend só aceitar webm, o registro por voz **quebra no iPhone**.
  - **Duração:** o app para a gravação em 60 s (`DURACAO_MAXIMA_SEGUNDOS`). O `.webm` do Chrome sai sem duração nos metadados, então o cliente manda `duracaoSegundos` (informativa); o servidor deve medir ou limitar por conta própria.
  - **Telas (passo 2 e 3):** celular em `/app/registrar` (gravar), `/confirmar?mensagem=<id>` e `/sucesso?transacao=<id>`; na web, `/confirmar` e `/sucesso` só redirecionam para `/app/registrar`, onde o cartão "Revisar lançamento" aparece ao lado do gravador.
  - **Desvios do design:**
    - O Figma mostra transcrição ao vivo e chips Valor/Local/Pagamento marcados durante a gravação. A transcrição só existe depois do envio (a IA roda no servidor), então a tela mostra a frase de exemplo e a legenda "Ouvindo…"; a transcrição real aparece quando o rascunho chega.
    - O brilho do fundo da tela "Ouvindo" é verde-limão no design e não tem token; foi usado o menta com baixa opacidade.
    - "Despesa salva" no Figma diz "Salva em Alimentação" ao lado do selo "Mercado"; a tela usa a categoria da despesa salva.
    - "Pagamento" e "Data" são campos nativos (`select` e `datetime-local`) em vez de linhas que abrem outra tela; a conta (ex.: "Nubank 4421") vem da IA e não é editável.
  - **Ouvir novamente (web):** toca o áudio recém-gravado, que fica só na memória da página. Depois de recarregar, o botão fica desabilitado.
  - **Descartar:** "Descartar" (web) e "Descartar gravação" (celular) apagam o rascunho no servidor. Voltar sem descartar deixa o rascunho lá (ver README dos mocks).
  - **Teste sem microfone:** o Chrome tem os flags `--use-fake-device-for-media-stream --use-fake-ui-for-media-stream` (microfone de teste, sem pedir permissão). Ainda não foram testados neste projeto; se não funcionarem, use o microfone do computador em `localhost`.
- **Orçamento (A5):**
  - **Base:** a branch `feat/a5-orcamento` parte da `main` já com a A4 (PR #37), de onde vêm `lerValor` (`utils/entrada-de-formulario.ts`) e `components/feedback/aviso.tsx`.
  - **Passos:**
    1. Contrato: `schemas/orcamento.ts`, mock com estado em `mocks/handlers.ts` e `mocks/dados.ts`, linhas no README dos mocks.
    2. Contas em `utils/resumo-orcamento.ts` (funções puras).
    3. Hooks `services/use-dados-orcamento.ts` e `services/use-salvar-orcamento-mutation.ts` (ao salvar, invalida `["orcamento"]`).
    4. Tela: `pages/orcamento.tsx`, peças em `components/orcamento/` (cartão global, cartão de categoria, formulário de metas) e rota em `router.tsx`. Reusar `SeletorDeMes`, `Card`, `ProgressBar`, `Money`, `Input` e `components/feedback/`.
    5. Atualizar o `CLAUDE.md` do frontend (e `view-component.tsx`, se a `ProgressBar` ganhar o tom de erro), rodar `pnpm lint` e `pnpm build`, comparar com o frame "App Web · Orçamento" (node `1:2011`) e testar em 390 px.
  - **Contrato (validar com o backend):**
    - `GET /api/orcamento?mes=AAAA-MM` → `{ mes, limite, categorias: [{ categoriaId, limite }] }`. O campo `limite` continua igual, porque o Início já usa.
    - `PUT /api/orcamento?mes=AAAA-MM` com `{ limite, categorias }` substitui as metas do mês e devolve o mesmo formato; `limite: null` remove a meta global, e categoria fora da lista fica sem limite.
    - `categorias` vem sempre na resposta (lista vazia, nunca omitida): sem ela, a validação falha e o Início mostra "Sem limite".
    - Cada mês tem as próprias metas: sem metas salvas, `limite` é nulo e `categorias` vem vazia, sem herdar do mês anterior. Confirmar com o produto se a herança deve entrar depois.
    - O PR #38 criou a tabela `orcamento` (V5), só com a meta global (`limite` obrigatório, um por usuário e mês); os limites por categoria ainda precisam de uma migration. Atenção: o front permite limite por categoria **sem** meta global, então os limites por categoria não podem depender de uma linha em `orcamento`. No backend, `usuario_id` vem da sessão, a categoria precisa ser padrão ou do próprio usuário, e os valores são validados de novo (positivos, `numeric(12,2)`).
  - **Contas:**
    - Gasto: despesas do mês (`GET /api/transacoes?mes=`), no total e por categoria.
    - Disponível = limite − gasto. Limite diário sugerido = disponível ÷ dias que faltam, sem contar hoje.
    - Média atual = `mediaDiaria` de `resumirMes`. Previsão de fechamento = média × dias do mês.
    - Último dia do mês ou limite estourado: sem limite diário sugerido. Mês passado: sem limite diário nem previsão.
    - Sem meta global: o cartão mostra o gasto e o botão para definir a meta.
  - **Alertas:** a partir de 80% (percentual arredondado, como o Mercado do design) a pílula do percentual e a barra ficam no tom escuro, com o cartão ainda branco; acima de 100% usam `--color-danger`. A pílula da meta global segue a mesma regra: "Dentro da meta", "Perto do limite" (80% ou mais) e "Acima da meta" (mais de 100%, com `--color-danger-on-dark`). É só visual, sem notificação. Previsão acima do limite mostra "R$ X acima do limite de R$ Y", com X em vermelho (`--color-danger-on-dark`) e Y em branco (`--color-paper`) (decisão de Arthur; o design só tem "economia estimada"). Abaixo de 1400 px o cartão global empilha, para o texto caber. O design também não tem o estado estourado: confirmar. Confirmar também se a pílula da meta global deve considerar a previsão: hoje ela olha só o gasto, então pode mostrar "Dentro da meta" ao lado de "acima do limite".
  - **Categorias:** um cartão para cada categoria da API, mesmo sem gasto ou sem limite. A soma dos limites por categoria não precisa bater com a meta global.
  - **Desvios do design:**
    - Só existe o frame web. No celular, os mesmos componentes empilham em uma coluna (o "Definir limite" do Início leva para esta tela).
    - "Ajustar metas" não tem tela desenhada: é um `<dialog>` nativo com um campo para a meta global e um por categoria. Campo vazio fica sem limite.
    - Em mês sem metas, o diálogo oferece "Copiar de <mês anterior>" (preenche os campos; ainda é preciso salvar). Meses passados podem ser editados. Decisões de Arthur.
    - No Início, o limite só mostra centavos quando a meta tem centavos.
    - O design diz "Lazer e Outros"; a tela usa o nome que vem da API ("Outros") e o mesmo ícone das outras telas (`receipt`, não `sparkles`).
    - Estados que o design não tem: limite atingido, meta estourada (o indicador "Disponível" vira "Excedente"), categoria sem limite e mês sem meta. Em mês passado, o limite diário e a previsão somem.
    - Alguns números do frame não fecham entre si (a soma das categorias é R$ 1.891,80 contra R$ 1.842,60 no total; média diária, previsão e largura da barra global também). Valem as contas acima.
  - **Acesso no celular (citar na descrição do PR):** a barra inferior continua com os três itens do design; no Início, "limite R$ 3.000 ›" e "Definir limite" levam a `/app/orcamento` no mês escolhido (`?mes=`). Muda `components/inicio/barra-do-limite.tsx`, da B3 (Luca), e vale também para a Visão geral na web.
