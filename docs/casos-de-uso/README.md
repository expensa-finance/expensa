# Expensa: casos de uso

Este diretório descreve os casos de uso planejados até agora. Cada caso tem um arquivo próprio, todos no mesmo modelo. Este índice reúne o que vale para todos: atores, diagrama geral, regras de negócio transversais, rastreabilidade e o que ficou de fora.

## Critério de escopo

Entram só os fluxos que aparecem **ao mesmo tempo** nas duas fontes:

- a arquitetura, em [ARCHITECTURE.md](../../ARCHITECTURE.md);
- o design, em [expensa_project.pen](../../expensa_project.pen) e no Figma, mapeado na seção 8 de [fontes/frontend/CLAUDE.md](../../fontes/frontend/CLAUDE.md) e nas tarefas de [docs/TAREFAS.md](../TAREFAS.md).

O que aparece em só uma das fontes está listado em [Fora de escopo e divergências](#fora-de-escopo-e-divergências), com a origem de cada item. Quando uma divergência afeta um caso que está no escopo (por exemplo, um campo que a tela mostra e o modelo de dados não tem), ela aparece em **Pontos em aberto** no próprio caso.

## Atores

| Ator | Tipo | Descrição |
|---|---|---|
| Visitante | Principal | Pessoa sem sessão ativa. Cria conta ou entra. |
| Usuário | Principal | Cliente com role `USUARIO`. Registra e consulta os próprios gastos. |
| Worker | Secundário (sistema) | Processo Spring Boot com perfil `worker`, que consome a fila do JobRunr. |
| Provedor de IA | Secundário (externo) | OpenAI ou Gemini, via Spring AI. Transcreve o áudio e extrai o gasto. |

O Visitante vira Usuário quando conclui o [UC02 Entrar](UC02-entrar.md).

## Casos de uso

| ID | Caso de uso | Ator principal | Arquivo |
|---|---|---|---|
| UC01 | Criar conta | Visitante | [UC01-criar-conta.md](UC01-criar-conta.md) |
| UC02 | Entrar | Visitante | [UC02-entrar.md](UC02-entrar.md) |
| UC03 | Registrar despesa por voz | Usuário | [UC03-registrar-despesa-por-voz.md](UC03-registrar-despesa-por-voz.md) |
| UC04 | Processar mensagem de voz | Worker | [UC04-processar-mensagem-de-voz.md](UC04-processar-mensagem-de-voz.md) |
| UC05 | Revisar e confirmar rascunho | Usuário | [UC05-revisar-e-confirmar-rascunho.md](UC05-revisar-e-confirmar-rascunho.md) |
| UC06 | Consultar visão geral | Usuário | [UC06-consultar-visao-geral.md](UC06-consultar-visao-geral.md) |
| UC07 | Consultar despesas | Usuário | [UC07-consultar-despesas.md](UC07-consultar-despesas.md) |
| UC08 | Consultar relatórios | Usuário | [UC08-consultar-relatorios.md](UC08-consultar-relatorios.md) |

## Diagrama geral

O Mermaid não tem um diagrama de casos de uso da UML. O diagrama abaixo usa um `flowchart` com a mesma leitura: atores fora do retângulo do sistema, casos de uso em formato de cápsula e as relações `include` nas setas tracejadas.

```mermaid
flowchart LR
    visitante["Visitante"]
    usuario["Usuário"]
    worker["Worker (JobRunr)"]
    ia["Provedor de IA"]

    subgraph sistema [Expensa]
        uc01(["UC01 Criar conta"])
        uc02(["UC02 Entrar"])
        uc03(["UC03 Registrar despesa por voz"])
        uc04(["UC04 Processar mensagem de voz"])
        uc05(["UC05 Revisar e confirmar rascunho"])
        uc06(["UC06 Consultar visão geral"])
        uc07(["UC07 Consultar despesas"])
        uc08(["UC08 Consultar relatórios"])
    end

    visitante --- uc01
    visitante --- uc02
    usuario --- uc03
    usuario --- uc05
    usuario --- uc06
    usuario --- uc07
    usuario --- uc08

    uc03 -.->|"include"| uc04
    uc03 -.->|"include"| uc05

    worker --- uc04
    uc04 --- ia
```

## Visão do fluxo de registro

O registro é assíncrono: a API só recebe o áudio e enfileira, o Worker chama a IA e grava um rascunho, e o lançamento só existe depois que o Usuário confirma. A mensagem passa pelos status abaixo, definidos na entidade `MENSAGEM`.

```mermaid
stateDiagram-v2
    [*] --> PROCESSANDO: UC03 envia o áudio
    PROCESSANDO --> RASCUNHO: UC04 extraiu e validou o gasto
    PROCESSANDO --> ERRO: UC04 falhou
    RASCUNHO --> CONFIRMADA: UC05 confirmar
    CONFIRMADA --> [*]
    ERRO --> [*]
```

Não há status para o rascunho descartado. Ver os pontos em aberto do [UC05](UC05-revisar-e-confirmar-rascunho.md).

## Regras de negócio transversais

| ID | Regra | Fonte |
|---|---|---|
| RN01 | O `usuario_id` vem sempre da sessão autenticada. Nunca vem do corpo, da URL ou de um header. | ARCHITECTURE.md, seção 5 |
| RN02 | Toda leitura e escrita nas tabelas do cliente é filtrada pelo usuário logado (`findByIdAndUsuarioId` e similares). Um recurso de outro usuário responde `404`, como se não existisse. | ARCHITECTURE.md, seção 5 |
| RN03 | O job do Worker recebe o `usuarioId` como parâmetro e abre o `UsuarioContext` com ele antes de processar. | ARCHITECTURE.md, seção 5 |
| RN04 | Toda requisição autenticada usa o cookie de sessão. Toda requisição que altera estado envia o token CSRF no header `X-XSRF-TOKEN`. | ARCHITECTURE.md, seção 4 |
| RN05 | O lançamento só é criado quando o Usuário confirma o rascunho. A IA nunca grava um lançamento sozinha. | ARCHITECTURE.md, seções 1 e 3 |
| RN06 | As telas de consulta leem o banco direto, sem passar pela IA. | ARCHITECTURE.md, seção 1 |
| RN07 | Valores em dinheiro são `numeric(12,2)` no banco e aparecem em reais (BRL), com `Intl.NumberFormat("pt-BR")`. Datas usam `Intl.DateTimeFormat("pt-BR")`. | ARCHITECTURE.md, seção 4; CLAUDE.md do frontend, seção 7 |
| RN08 | Categorias padrão (`usuario_id` nulo) valem para todos os usuários. Um lançamento só pode usar uma categoria padrão ou uma categoria do próprio usuário. | ARCHITECTURE.md, seção 4 |
| RN09 | O PWA nunca guarda em cache as respostas de `/api/*`. | CLAUDE.md do frontend, seção 9 |
| RN10 | O e-mail é único na plataforma. | ARCHITECTURE.md, seção 5 |

## Rastreabilidade

Os endpoints marcados como "a definir" não estão documentados na arquitetura e não foram inventados aqui.

| Caso de uso | Tela no design | Rota | Tarefa | Endpoints | Módulo do backend |
|---|---|---|---|---|---|
| UC01 | Criar Conta / App Web · Criar Conta | `/criar-conta` | A3 | a definir | `seguranca` |
| UC02 | Entrar / App Web · Entrar | `/entrar` | A3, B1 (guard) | login a definir; `GET /api/me` | `seguranca` |
| UC03 | Ouvindo / App Web · Registrar por voz | `/app/registrar` | A4 | `POST /api/mensagens`, `GET /api/mensagens/{id}` | `mensagem` |
| UC04 | (sem tela) | — | backend | — (job JobRunr) | `mensagem`, `ingestao` |
| UC05 | Confirmar Despesa, Despesa Salva | `/app/registrar/confirmar`, `/app/registrar/sucesso` | A4 | `POST /api/rascunhos/{id}/confirmar`; editar e descartar a definir | `ingestao`, `transacao` |
| UC06 | Home / App Web Expensa (Visão geral) | `/app` | B3 | a definir | `relatorio`, `transacao` |
| UC07 | Despesas / App Web · Despesas | `/app/despesas` | B4 | `GET /api/transacoes/{id}`; listagem a definir | `transacao`, `categoria` |
| UC08 | Relatórios | `/app/relatorios` | B5 | a definir | `relatorio` |

## Fora de escopo e divergências

Itens que aparecem em só uma fonte. Para entrarem, precisam ser incluídos na outra fonte e ganhar um caso de uso aqui.

### Só no design

| Item | Onde aparece |
|---|---|
| Entrar e criar conta com Google | Entrar, Criar Conta. Já excluído em TAREFAS.md, "Decisões e pendências". |
| Esqueci a senha | Entrar |
| Lembrar de mim | Entrar |
| Exportar CSV | App Web · Despesas |
| Orçamento: meta global, limites por categoria, alertas e previsão de fechamento | App Web · Orçamento (tarefa A5); blocos "disponíveis" e "limite" na Visão geral |
| Forma de pagamento e cartão (Crédito, Débito, Pix, "Nubank 4421") | Confirmar Despesa, Despesas, Visão geral |
| Landing page ("Site Expensa") | Site Expensa. Já fora da fase 1 em TAREFAS.md. |

### Só na arquitetura

| Item | Onde aparece |
|---|---|
| Registro por texto, foto e PDF | ARCHITECTURE.md, seções 1 e 4 (`MENSAGEM.tipo`) |
| Categorias personalizadas do usuário | ARCHITECTURE.md, seção 4 |
| Casos do ADMIN: gerenciar planos, suspender contas, ver métricas | ARCHITECTURE.md, seção 4 |
| Lançamento manual (cadastro sem IA) | ARCHITECTURE.md, seção 4 (`TRANSACAO.origem = MANUAL`). O design mostra lançamentos "Manual" na lista, mas não tem tela para criá-los. |
| Sair (logout) | Implícito na sessão por cookie; nenhuma das fontes descreve o fluxo nem a tela. |

### Só no README

| Item | Onde aparece |
|---|---|
| Registro pelo WhatsApp | README.md. O ARCHITECTURE.md exclui o WhatsApp e a Evolution API. |
