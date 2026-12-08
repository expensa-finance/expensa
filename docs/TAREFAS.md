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
- Responsáveis: `Arthur` (coluna A) e `Luca` (coluna B).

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
| A4 | Registrar por voz: gravador (`MediaRecorder`), waveform, rascunho, Confirmar despesa, Despesa salva | Arthur | Feito | [#37](https://github.com/expensa-finance/expensa/pull/37) | Arthur, 2026-12-06 | A2, B1, B2 |
| B3 | Início (mobile) / Visão geral (web) | Luca | Feito | [#33](https://github.com/expensa-finance/expensa/pull/33) | Luca, 2026-12-06 | A2, B1, B2 |
| B4 | Despesas: lista mobile, tabela web, filtros, busca | Luca | Feito | [#34](https://github.com/expensa-finance/expensa/pull/34) | Luca, 2026-12-06 | A2, B1, B2 |

## Fase 3: análises

| ID | Tarefa | Responsável | Status | PR | Feito por / data | Depende de |
|---|---|---|---|---|---|---|
| A5 | Orçamento: meta global e limites por categoria | Arthur | A fazer | | | A2, B1, B2 |
| B5 | Relatórios: gastos por dia, por categoria, insight | Luca | Em andamento | | | A2, B1, B2 |

## Fase 4: acabamento

| ID | Tarefa | Responsável | Status | PR | Feito por / data | Depende de |
|---|---|---|---|---|---|---|
| A6 | PWA (manifest, ícones, offline básico) e estados de erro, vazio e carregando | Arthur | A fazer | | | Fase 3 |
| B6 | Acessibilidade, testes (Vitest), revisão visual contra o Figma, trocar mocks pela API real | Luca | A fazer | | | Fase 3 |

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
- **Estado de erro (provisório, A3):** o design não tem cor de erro. Foram criados `--color-danger` (`#B3261E`, fundo claro) e `--color-danger-on-dark` (`#FF9A8F`, fundo escuro), usados pelo `Input` (borda e mensagem, com `role="alert"` e `aria-invalid`) e pelos formulários de auth. Confirmar os valores com o design e checar o contraste; também falta definir toasts de erro.
- **Telas de auth (A3):** usam o `AuthLayout` e os guards da B1; depois do login ou cadastro, o `RotaVisitante` redireciona para `/app` ou para a tela pedida. Textos, rótulos, botão de voltar (Criar conta, celular) e proporção da web conferidos com os frames do Figma. Ficam de fora, por escopo da fase 1, "Continuar com Google" e "Esqueci a senha".
- **Estado de foco (pendente, A2):** o design também não define foco. Valores provisórios: campos com `focus-within:border-mint` (escuro) ou `border-accent` (claro); botões e chips com `outline-2 outline-offset-2 outline-mint-mid`. Confirmar com o design e checar o contraste em fundo claro e escuro.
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

