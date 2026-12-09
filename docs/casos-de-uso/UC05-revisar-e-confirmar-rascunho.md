# UC05: Revisar e confirmar rascunho

[Voltar ao índice](README.md)

## Identificação

| Campo | Valor |
|---|---|
| Ator principal | Usuário |
| Atores secundários | — |
| Objetivo | Conferir o que a IA entendeu, corrigir se preciso e transformar o rascunho em lançamento. |
| Fase | Fase 2 (tarefa A4) |
| Incluído por | [UC03 Registrar despesa por voz](UC03-registrar-despesa-por-voz.md) |

## Pré-condições

- O Usuário tem sessão ativa.
- Existe uma `MENSAGEM` do Usuário com status `RASCUNHO` ([UC04](UC04-processar-mensagem-de-voz.md)).

## Gatilho

A consulta de status do UC03 recebe `RASCUNHO`.

## Pós-condições

- **Sucesso:** existe uma `TRANSACAO` do Usuário com `tipo`, `valor`, `descricao`, `data`, `categoria_id`, `origem = AUDIO` e `mensagem_id` apontando para a mensagem. A `MENSAGEM` tem status `CONFIRMADA`.
- **Descartado:** nenhuma `TRANSACAO` é criada.

## Fluxo principal

1. O sistema mostra a tela Confirmar Despesa ("Revise o card") com o valor detectado, o estabelecimento, a categoria e a data.
2. O Usuário confere os dados e toca em "Salvar despesa" (Confirmar).
3. O sistema envia `POST /api/rascunhos/{id}/confirmar`, com cookie e token CSRF.
4. A API carrega o rascunho filtrando pelo usuário logado e verifica que ele ainda está em `RASCUNHO`.
5. A API cria a `TRANSACAO` com os dados do rascunho, `origem = AUDIO` e `mensagem_id`, e muda a `MENSAGEM` para `CONFIRMADA`, na mesma transação do banco.
6. A API responde com sucesso.
7. O sistema mostra a tela Despesa Salva ("Despesa registrada", "Salva em <categoria>").
8. O Usuário toca em "Falar outra despesa" e volta ao [UC03](UC03-registrar-despesa-por-voz.md), ou vai para a lista de despesas ([UC07](UC07-consultar-despesas.md)).

## Fluxos alternativos

- **FA01, passo 2: editar.** O Usuário toca em "Revisar lançamento" e altera valor, estabelecimento (descrição), categoria ou data. O sistema valida os campos (valor maior que zero, data válida, categoria disponível para o usuário) e volta ao passo 2 com os valores novos.
- **FA02, passo 2: descartar.** O Usuário toca em "Descartar". O sistema pede confirmação, descarta o rascunho e volta para a tela anterior ao UC03. Nenhuma `TRANSACAO` é criada.
- **FA03, passo 2: ouvir novamente.** O Usuário toca em "Ouvir novamente" e o sistema reproduz o áudio gravado. Volta ao passo 2.

## Fluxos de exceção

- **FE01, passo 4: rascunho não encontrado.** O id não existe ou é de outro usuário. A API responde `404`. O sistema informa que o rascunho não está mais disponível.
- **FE02, passo 4: rascunho já confirmado.** Por exemplo, por clique duplo ou em outra aba. A API não cria uma segunda `TRANSACAO`. O sistema mostra a tela Despesa Salva ou informa que a despesa já foi registrada.
- **FE03, passo 3: sessão expirada.** A API responde `401`. O sistema leva para o [UC02](UC02-entrar.md). O rascunho continua no servidor.
- **FE04, passo 3: sem conexão ou erro do servidor.** O sistema mantém a tela com os dados editados e oferece tentar de novo.

## Regras de negócio

- [RN02](README.md#regras-de-negócio-transversais): o rascunho é carregado com o usuário logado; um id de outro usuário responde `404`.
- [RN05](README.md#regras-de-negócio-transversais): só esta confirmação cria a `TRANSACAO`.
- [RN07](README.md#regras-de-negócio-transversais): o valor é exibido em BRL e gravado como `numeric(12,2)`.
- [RN08](README.md#regras-de-negócio-transversais): a categoria escolhida na edição é padrão ou do próprio usuário.
- **RN-UC05-1:** um rascunho gera no máximo uma `TRANSACAO` (relação `MENSAGEM |o--o| TRANSACAO`).
- **RN-UC05-2:** a criação da `TRANSACAO` e a mudança da `MENSAGEM` para `CONFIRMADA` acontecem na mesma transação do banco.

## Diagrama de sequência

```mermaid
sequenceDiagram
    autonumber
    actor U as Usuário
    participant FE as React
    participant API as api
    participant DB as PostgreSQL

    FE-->>U: Confirmar Despesa com o rascunho
    opt Editar
        U->>FE: Altera valor, estabelecimento, categoria ou data
    end
    U->>FE: Salvar despesa
    FE->>API: POST /api/rascunhos/{id}/confirmar (cookie + CSRF)
    API->>DB: Busca rascunho por id e usuario_id
    alt encontrado e em RASCUNHO
        API->>DB: Cria TRANSACAO (origem AUDIO) e MENSAGEM vira CONFIRMADA
        API-->>FE: 200
        FE-->>U: Despesa Salva
    else não encontrado ou de outro usuário
        API-->>FE: 404
        FE-->>U: Rascunho indisponível
    end
```

## Rastreabilidade

| Item | Valor |
|---|---|
| Telas | Confirmar Despesa, Despesa Salva (mobile); revisão dentro de App Web · Registrar por voz |
| Rotas | `/app/registrar/confirmar`, `/app/registrar/sucesso` |
| Tarefa | A4 |
| Endpoints | `POST /api/rascunhos/{id}/confirmar`; editar e descartar a definir |
| Entidades | `MENSAGEM`, rascunho, `TRANSACAO`, `CATEGORIA` |
| Módulos do backend | `ingestao`, `transacao` |

## Pontos em aberto

- Não está definido como a edição chega à API: se os campos editados vão no corpo do `confirmar` ou se há um endpoint próprio para alterar o rascunho.
- Não há endpoint nem status para o rascunho descartado. Os status de `MENSAGEM` são `PROCESSANDO`, `RASCUNHO`, `CONFIRMADA` e `ERRO`; falta decidir se o descarte apaga a mensagem ou cria um status novo, como `DESCARTADA`.
- "Ouvir novamente" (FA03) depende de o áudio ficar disponível (ver os pontos em aberto do UC03).
- O campo Pagamento da tela está fora de escopo (ver o índice): não há coluna para ele em `TRANSACAO`.
- O rascunho da IA sempre vira `DESPESA`? O modelo aceita `RECEITA`, mas o design só mostra despesas.
