# UC07: Consultar despesas

[Voltar ao índice](README.md)

## Identificação

| Campo | Valor |
|---|---|
| Ator principal | Usuário |
| Atores secundários | — |
| Objetivo | Encontrar e conferir os próprios lançamentos (extrato). |
| Fase | Fase 2 (tarefa B4) |

## Pré-condições

- O Usuário tem sessão ativa ([UC02](UC02-entrar.md)).

## Gatilho

O Usuário toca em "Despesas" na navegação ou em "Ver todas as despesas" na [Visão geral](UC06-consultar-visao-geral.md).

## Pós-condições

- Nenhuma alteração de dados. É só leitura.

## Fluxo principal

1. O sistema pede à API os lançamentos do Usuário no mês corrente.
2. A API devolve as `TRANSACAO` do Usuário no período, ordenadas da mais recente para a mais antiga.
3. O sistema mostra o cabeçalho com o período (por exemplo, "Março de 2025"), o número de lançamentos e o total.
4. O sistema mostra os chips de categoria com a contagem de cada uma (por exemplo, "Todos (23)", "Alimentação (9)").
5. O sistema mostra os lançamentos: lista agrupada por dia no mobile e tabela no web, com data, estabelecimento (descrição), categoria, origem (Voz ou Manual) e valor.

## Fluxos alternativos

- **FA01, passo 5: buscar.** O Usuário digita em "Buscar despesa..." / "Buscar local ou valor...". O sistema filtra os lançamentos pela descrição ou pelo valor.
- **FA02, passo 4: filtrar por categoria.** O Usuário toca em um chip de categoria. O sistema mostra só os lançamentos daquela categoria. "Todos" remove o filtro.
- **FA03, passo 3: trocar o período.** O Usuário escolhe outro mês. O sistema repete o fluxo a partir do passo 1 com o novo período.
- **FA04, passo 2: sem lançamentos.** O sistema mostra o estado vazio, com o convite para registrar por voz ([UC03](UC03-registrar-despesa-por-voz.md)).
- **FA05, FA01 ou FA02: busca ou filtro sem resultado.** O sistema informa que nada foi encontrado e oferece limpar os filtros.

## Fluxos de exceção

- **FE01, passo 1: sem conexão.** O sistema mostra o estado "sem conexão".
- **FE02, passo 1: sessão expirada.** A API responde `401`. O sistema leva para o [UC02](UC02-entrar.md).
- **FE03: lançamento de outro usuário.** Uma requisição a `GET /api/transacoes/{id}` com o id de uma transação de outro usuário responde `404`, como se ela não existisse.

## Regras de negócio

- [RN01](README.md#regras-de-negócio-transversais) e [RN02](README.md#regras-de-negócio-transversais): a consulta usa o usuário da sessão (`findAllByUsuarioIdAndDataBetween`), nunca um id vindo do cliente.
- [RN06](README.md#regras-de-negócio-transversais): leitura direta do banco, sem IA.
- [RN07](README.md#regras-de-negócio-transversais): valores em BRL, datas em pt-BR.
- [RN09](README.md#regras-de-negócio-transversais): as respostas da API não ficam no cache do PWA.
- **RN-UC07-1:** a origem "Voz" corresponde a `origem = AUDIO`, e "Manual" a `origem = MANUAL`.

## Rastreabilidade

| Item | Valor |
|---|---|
| Telas | Despesas (mobile), App Web · Despesas |
| Rota | `/app/despesas` |
| Tarefa | B4 |
| Endpoints | `GET /api/transacoes/{id}`; listagem com período, categoria e busca a definir |
| Entidades | `TRANSACAO`, `CATEGORIA` |
| Módulos do backend | `transacao`, `categoria` |

## Pontos em aberto

- O endpoint de listagem, os parâmetros de filtro e a paginação não estão definidos.
- Não está definido se a busca e os filtros rodam na API ou no navegador sobre o mês carregado.
- A tabela do web tem a coluna Pagamento e o filtro "Pagamento: Todos", e a tela tem "Exportar CSV". Os dois estão fora de escopo (ver o índice).
- A arquitetura cita a edição e a exclusão de lançamentos ("não altera e não apaga" nos testes de isolamento), mas o design não tem essas ações na lista. Quando entrarem nas duas fontes, viram um caso de uso próprio.
