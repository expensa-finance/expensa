# UC08: Consultar relatórios

[Voltar ao índice](README.md)

## Identificação

| Campo | Valor |
|---|---|
| Ator principal | Usuário |
| Atores secundários | — |
| Objetivo | Entender como os gastos se distribuem no mês, por dia e por categoria. |
| Fase | Fase 3 (tarefa B5) |

## Pré-condições

- O Usuário tem sessão ativa ([UC02](UC02-entrar.md)).

## Gatilho

O Usuário toca em "Relatórios" na navegação.

## Pós-condições

- Nenhuma alteração de dados. É só leitura.

## Fluxo principal

1. O sistema pede à API o relatório do mês corrente do Usuário.
2. A API agrega as `TRANSACAO` do tipo `DESPESA` do Usuário no período: total por dia e total por categoria, e o total do mês anterior para comparação.
3. O sistema mostra o total do mês, a média diária e a comparação com o mês anterior (por exemplo, "12% menor que fevereiro").
4. O sistema mostra o gráfico "Gastos por dia", com uma barra por dia.
5. O sistema mostra "Por categoria", com o valor e a proporção de cada categoria.
6. O sistema mostra um insight sobre o mês (por exemplo, "Comida fora de casa caiu 8%").

## Fluxos alternativos

- **FA01, passo 3: trocar o período.** O Usuário escolhe outro mês ("Veja o mês fechado"). O sistema repete o fluxo a partir do passo 1 com o novo período.
- **FA02, passo 2: mês sem lançamentos.** O sistema mostra o estado vazio, sem gráficos.
- **FA03, passo 3: sem dados do mês anterior.** O sistema omite a comparação e o insight.

## Fluxos de exceção

- **FE01, passo 1: sem conexão.** O sistema mostra o estado "sem conexão".
- **FE02, passo 1: sessão expirada.** A API responde `401`. O sistema leva para o [UC02](UC02-entrar.md).
- **FE03, passo 1: erro do servidor.** O sistema mostra o estado de erro com a opção de tentar de novo.

## Regras de negócio

- [RN02](README.md#regras-de-negócio-transversais): só entram os lançamentos do Usuário.
- [RN06](README.md#regras-de-negócio-transversais): agregações feitas no banco, sem IA.
- [RN07](README.md#regras-de-negócio-transversais): valores em BRL, datas em pt-BR.
- **RN-UC08-1:** as agregações usam só transações com `tipo = DESPESA`.

## Rastreabilidade

| Item | Valor |
|---|---|
| Tela | Relatórios (mobile) |
| Rota | `/app/relatorios` |
| Tarefa | B5 |
| Endpoints | a definir |
| Entidades | `TRANSACAO`, `CATEGORIA` |
| Módulo do backend | `relatorio` |

## Pontos em aberto

- O endpoint do relatório e o formato da resposta não estão definidos.
- O design só tem a versão mobile de Relatórios. Não há frame web.
- Como o insight é gerado não está definido. Pela RN06, ele deve vir de uma regra sobre os números (por exemplo, a categoria com a maior variação contra o mês anterior), não da IA. A "economia estimada" que aparece junto depende da mesma definição.
