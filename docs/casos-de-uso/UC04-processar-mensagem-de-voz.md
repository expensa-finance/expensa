# UC04: Processar mensagem de voz

[Voltar ao índice](README.md)

## Identificação

| Campo | Valor |
|---|---|
| Ator principal | Worker (JobRunr) |
| Atores secundários | Provedor de IA (OpenAI ou Gemini, via Spring AI) |
| Objetivo | Transformar o áudio enviado no UC03 em um rascunho de despesa estruturado. |
| Fase | Backend, sem tarefa de frontend |
| Incluído por | [UC03 Registrar despesa por voz](UC03-registrar-despesa-por-voz.md) |

## Pré-condições

- Existe uma `MENSAGEM` do tipo `AUDIO` com status `PROCESSANDO`.
- Existe um job na fila do JobRunr com o id da mensagem e o `usuarioId`.

## Gatilho

O Worker pega o job da fila.

## Pós-condições

- **Sucesso:** a `MENSAGEM` tem status `RASCUNHO` e há um rascunho com tipo, valor, descrição, data e categoria, pronto para o [UC05](UC05-revisar-e-confirmar-rascunho.md).
- **Falha:** a `MENSAGEM` tem status `ERRO`. Nenhum rascunho nem `TRANSACAO` é criado.
- **Sempre:** o `UsuarioContext` é fechado no fim, com sucesso ou com erro.

## Fluxo principal

1. O Worker pega o job e abre o `UsuarioContext` com o `usuarioId` recebido como parâmetro.
2. O Worker carrega a `MENSAGEM` filtrando pelo `usuarioId` e lê o áudio.
3. O Worker envia o áudio ao Provedor de IA para transcrição.
4. O Provedor de IA devolve o texto transcrito.
5. O Worker envia o texto ao Provedor de IA, com as categorias disponíveis para o usuário (padrão e próprias), pedindo a extração do gasto em JSON: tipo, valor, descrição (local ou estabelecimento), data e categoria.
6. O Provedor de IA devolve o JSON.
7. O Worker valida o JSON: valor positivo com no máximo 2 casas decimais, data válida, categoria entre as disponíveis para o usuário.
8. O Worker grava o rascunho ligado à `MENSAGEM`, com o `usuario_id` do contexto, e muda o status para `RASCUNHO`.
9. O Worker fecha o `UsuarioContext`.

## Fluxos alternativos

- **FA01, passo 6: data não mencionada.** O Worker usa a data do envio da mensagem (`MENSAGEM.criado_em`).
- **FA02, passo 7: categoria desconhecida.** A IA devolve uma categoria que o usuário não tem. O Worker grava o rascunho com a categoria "Outros", que o Usuário pode trocar no UC05.

## Fluxos de exceção

- **FE01, passos 3 a 6: falha temporária do Provedor de IA** (timeout, limite de taxa, erro 5xx). O JobRunr tenta o job de novo. Se esgotar as tentativas, segue o FE03.
- **FE02, passo 7: JSON inválido ou sem valor.** A IA não encontrou um gasto no áudio, ou devolveu um formato inválido. Segue o FE03.
- **FE03: falha definitiva.** O Worker muda o status da `MENSAGEM` para `ERRO`, registra o motivo no log e fecha o `UsuarioContext`.
- **FE04, passo 2: mensagem não encontrada para o usuário.** O job termina sem efeito e registra o erro no log. Esse caso indica um bug, porque o `usuarioId` do job veio da própria sessão.

## Regras de negócio

- [RN03](README.md#regras-de-negócio-transversais): o job recebe o `usuarioId` e abre o `UsuarioContext`.
- [RN02](README.md#regras-de-negócio-transversais): o Worker lê a mensagem e as categorias filtrando pelo usuário.
- [RN05](README.md#regras-de-negócio-transversais): o Worker grava só o rascunho, nunca a `TRANSACAO`.
- [RN08](README.md#regras-de-negócio-transversais): a categoria do rascunho é uma categoria padrão ou do próprio usuário.
- **RN-UC04-1:** a saída da IA é sempre validada antes de virar rascunho. Um valor que não passa na validação não é corrigido por suposição.

## Diagrama de sequência

```mermaid
sequenceDiagram
    autonumber
    participant Q as Fila JobRunr
    participant W as worker
    participant DB as PostgreSQL
    participant IA as Provedor de IA

    Q->>W: Job (mensagemId, usuarioId)
    W->>W: Abre UsuarioContext(usuarioId)
    W->>DB: Carrega MENSAGEM e categorias do usuário
    W->>IA: Transcreve o áudio
    IA-->>W: Texto
    W->>IA: Extrai o gasto em JSON
    IA-->>W: tipo, valor, descrição, data, categoria
    alt JSON válido
        W->>DB: Grava rascunho e status RASCUNHO
    else inválido ou tentativas esgotadas
        W->>DB: Status ERRO
    end
    W->>W: Fecha UsuarioContext
```

## Rastreabilidade

| Item | Valor |
|---|---|
| Telas | nenhuma (processo em segundo plano) |
| Tarefa | backend |
| Endpoints | nenhum (job JobRunr) |
| Entidades | `MENSAGEM`, `CATEGORIA`, rascunho |
| Módulos do backend | `mensagem`, `ingestao` |

## Pontos em aberto

- O modelo de dados não tem a entidade do rascunho. Falta decidir se o rascunho é uma tabela própria, colunas em `MENSAGEM` ou uma `TRANSACAO` com estado.
- A tela Confirmar Despesa mostra "98% confiança" e "Transcrito · 0:07". Nem a confiança nem a transcrição nem a duração do áudio têm lugar no modelo de dados.
- A existência de uma categoria "Outros" entre as padrão (FA02) aparece no design, mas a lista de categorias padrão não está definida na arquitetura.
- O número de tentativas do JobRunr no FE01 não está definido.
- O modelo `TRANSACAO` tem `data` (só data), mas o design mostra "Data e hora".
