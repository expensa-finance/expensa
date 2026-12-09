# UC06: Consultar visão geral

[Voltar ao índice](README.md)

## Identificação

| Campo | Valor |
|---|---|
| Ator principal | Usuário |
| Atores secundários | — |
| Objetivo | Ver de relance quanto gastou no mês, em quê, e os últimos lançamentos. |
| Fase | Fase 2 (tarefa B3) |

## Pré-condições

- O Usuário tem sessão ativa ([UC02](UC02-entrar.md)).

## Gatilho

O Usuário entra no app (destino padrão depois do login) ou toca em "Início" (mobile) / "Visão geral" (web).

## Pós-condições

- Nenhuma alteração de dados. É só leitura.

## Fluxo principal

1. O sistema pede à API o resumo do mês corrente do Usuário.
2. A API soma as `TRANSACAO` do Usuário no mês, filtrando por `usuario_id` e pelo período, e agrupa por categoria.
3. O sistema mostra a saudação com o nome do Usuário e a data de hoje.
4. O sistema mostra o total gasto no mês e a comparação com o mês anterior (por exemplo, "12% vs. fev").
5. O sistema mostra os indicadores do mês: número de lançamentos (com quantos foram por voz e quantos manuais), média diária, ticket médio e maior gasto.
6. O sistema mostra os gastos por categoria, com valor e proporção de cada uma.
7. O sistema mostra as últimas despesas, com estabelecimento, categoria, data e valor.
8. O Usuário pode tocar em "Ver todas as despesas" / "Ver tudo" para ir ao [UC07](UC07-consultar-despesas.md), ou em "Falar uma despesa" para ir ao [UC03](UC03-registrar-despesa-por-voz.md).

## Fluxos alternativos

- **FA01, passo 2: mês sem lançamentos.** O sistema mostra o estado vazio, com total R$ 0,00 e o convite para registrar a primeira despesa por voz.
- **FA02, passo 4: sem lançamentos no mês anterior.** O sistema omite a comparação.

## Fluxos de exceção

- **FE01, passo 1: sem conexão.** O app abre pelo cache do PWA, mas sem dados. O sistema mostra o estado "sem conexão".
- **FE02, passo 1: sessão expirada.** A API responde `401`. O sistema leva para o [UC02](UC02-entrar.md).
- **FE03, passo 1: erro do servidor.** O sistema mostra o estado de erro com a opção de tentar de novo.

## Regras de negócio

- [RN02](README.md#regras-de-negócio-transversais): só entram os lançamentos do Usuário.
- [RN06](README.md#regras-de-negócio-transversais): os números vêm do banco, sem IA.
- [RN07](README.md#regras-de-negócio-transversais): valores em BRL, datas em pt-BR.
- [RN09](README.md#regras-de-negócio-transversais): as respostas da API não ficam no cache do PWA.
- **RN-UC06-1:** os totais de gasto somam só as transações com `tipo = DESPESA`.
- **RN-UC06-2:** "por voz" conta as transações com `origem = AUDIO`; "manuais", as com `origem = MANUAL`.

## Rastreabilidade

| Item | Valor |
|---|---|
| Telas | Home (mobile), App Web Expensa (Visão geral) |
| Rota | `/app` |
| Tarefa | B3 |
| Endpoints | a definir (resumo do mês e últimas transações) |
| Entidades | `TRANSACAO`, `CATEGORIA`, `USUARIO` |
| Módulos do backend | `relatorio`, `transacao` |

## Pontos em aberto

- O endpoint do resumo e o formato da resposta não estão definidos.
- A arquitetura cita "saldo" no painel, mas o design só mostra gastos. Saldo depende de lançamentos de `RECEITA`, que nenhuma tela registra.
- O design mostra "Tempo poupado" (por exemplo, "3m 40s"). Não há dado no modelo para calcular esse indicador.
- O design mostra blocos de orçamento ("R$ 1.157,40 disponíveis", "limite R$ 3.000"), que estão fora de escopo (ver o índice).
