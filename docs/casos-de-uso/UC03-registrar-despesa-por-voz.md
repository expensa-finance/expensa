# UC03: Registrar despesa por voz

[Voltar ao índice](README.md)

## Identificação

| Campo | Valor |
|---|---|
| Ator principal | Usuário |
| Atores secundários | Worker e Provedor de IA, por meio do [UC04](UC04-processar-mensagem-de-voz.md) |
| Objetivo | Registrar um gasto falando, sem preencher formulário. |
| Fase | Fase 2 (tarefa A4) |
| Inclui | [UC04 Processar mensagem de voz](UC04-processar-mensagem-de-voz.md), [UC05 Revisar e confirmar rascunho](UC05-revisar-e-confirmar-rascunho.md) |

## Pré-condições

- O Usuário tem sessão ativa ([UC02](UC02-entrar.md)).
- O app está em contexto seguro (HTTPS ou `localhost`), condição para o `getUserMedia` e o `MediaRecorder` funcionarem.
- Há conexão com a internet.

## Gatilho

O Usuário toca em "Falar uma despesa" (mobile) ou em "Registrar por voz" na sidebar (web).

## Pós-condições

- **Sucesso:** existe uma `MENSAGEM` do tipo `AUDIO` do Usuário e, depois do [UC05](UC05-revisar-e-confirmar-rascunho.md), uma `TRANSACAO` com `origem = AUDIO` ligada a ela.
- **Falha antes do envio:** nada é gravado no servidor. O áudio é descartado no navegador.
- **Falha no processamento:** a `MENSAGEM` fica com status `ERRO` e nenhuma `TRANSACAO` é criada.

## Fluxo principal

1. O sistema pede a permissão do microfone ao navegador.
2. O Usuário permite.
3. O sistema começa a gravar com `MediaRecorder`, escolhendo o formato com `isTypeSupported` (`audio/webm;codecs=opus`, ou `audio/mp4` no Safari), e abre a tela Ouvindo com a waveform e o tempo de gravação.
4. O Usuário fala o gasto, por exemplo "Comi um hambúrguer de 40 reais no McDonald's".
5. O Usuário toca em "Toque para finalizar" / "Finalizar e revisar" (no web, também pela tecla Espaço).
6. O sistema para a gravação e envia `POST /api/mensagens` (multipart, com o áudio e o `mimeType`), com cookie de sessão e token CSRF.
7. A API salva a `MENSAGEM` com `tipo = AUDIO` e `status = PROCESSANDO`, enfileira o job com o `usuarioId` e responde `202 Accepted { id }`.
8. O sistema mostra o estado de processamento e consulta `GET /api/mensagens/{id}` a cada 1 a 2 segundos.
9. Em paralelo, o Worker executa o [UC04 Processar mensagem de voz](UC04-processar-mensagem-de-voz.md).
10. Quando o status passa a `RASCUNHO`, o sistema para a consulta e segue para o [UC05 Revisar e confirmar rascunho](UC05-revisar-e-confirmar-rascunho.md).

## Fluxos alternativos

- **FA01, passos 3 a 5: descartar a gravação.** O Usuário toca em "Descartar gravação". O sistema para a gravação, apaga o áudio do navegador sem enviar nada e volta para a tela anterior.
- **FA02, passo 1: permissão já concedida.** O navegador não pergunta de novo. Segue no passo 3.

## Fluxos de exceção

- **FE01, passo 2: permissão negada.** O sistema explica que precisa do microfone e mostra como permitir e tentar de novo. Nada é gravado.
- **FE02, passo 1: navegador sem suporte.** Sem `getUserMedia` ou `MediaRecorder`, ou fora de contexto seguro, o sistema informa que o registro por voz não está disponível neste navegador.
- **FE03, gatilho: sem conexão.** O botão de gravar fica desabilitado, com a explicação de que o registro depende do servidor. Não há fila offline na fase 1.
- **FE04, passo 6: falha no envio.** A rede ou a API falham. O sistema mantém o áudio em memória e oferece "Tentar de novo" ou "Descartar".
- **FE05, passo 6: sessão expirada.** A API responde `401`. O sistema leva o Usuário para o [UC02](UC02-entrar.md).
- **FE06, passo 8: processamento com erro.** O status passa a `ERRO`. O sistema para a consulta, informa que não entendeu o gasto e oferece "Falar outra despesa".
- **FE07, passo 8: processamento demorado.** Se o status não sair de `PROCESSANDO` depois de um tempo limite, o sistema para a consulta e avisa que o processamento demorou mais que o esperado.

## Regras de negócio

- [RN01](README.md#regras-de-negócio-transversais) e [RN04](README.md#regras-de-negócio-transversais): o `usuario_id` sai da sessão; o envio leva cookie e CSRF.
- [RN05](README.md#regras-de-negócio-transversais): o envio do áudio não cria lançamento; só a confirmação no UC05 cria.
- **RN-UC03-1:** a permissão do microfone só é pedida quando o Usuário toca para gravar, nunca ao abrir o app.
- **RN-UC03-2:** a gravação não é interrompida por atualização do PWA; o aviso de nova versão vem por toast.

## Diagrama de sequência

```mermaid
sequenceDiagram
    autonumber
    actor U as Usuário
    participant FE as React
    participant API as api
    participant DB as PostgreSQL
    participant W as worker

    U->>FE: Toca em Falar uma despesa
    FE->>U: Pede permissão do microfone
    U->>FE: Permite e fala o gasto
    U->>FE: Finalizar e revisar
    FE->>API: POST /api/mensagens (multipart, cookie + CSRF)
    API->>DB: Salva MENSAGEM (AUDIO, PROCESSANDO) e enfileira job com usuarioId
    API-->>FE: 202 Accepted { id }
    W->>DB: Executa o UC04 e grava o rascunho
    loop a cada 1 a 2 s
        FE->>API: GET /api/mensagens/{id}
        API-->>FE: PROCESSANDO, RASCUNHO ou ERRO
    end
    FE-->>U: Abre o UC05 com o rascunho
```

## Rastreabilidade

| Item | Valor |
|---|---|
| Telas | Ouvindo (mobile), App Web · Registrar por voz |
| Rota | `/app/registrar` |
| Tarefa | A4 |
| Endpoints | `POST /api/mensagens`, `GET /api/mensagens/{id}` |
| Entidades | `MENSAGEM` |
| Módulo do backend | `mensagem` |

## Pontos em aberto

- O design mostra textos de transcrição ao vivo durante a gravação ("Ouvindo o valor…", "Ouvindo forma de pagamento e parcelas..."). A arquitetura só processa o áudio depois do envio, então esses textos não têm de onde vir na fase 1.
- O tempo limite de processamento (FE07) e o tamanho ou duração máximos do áudio não estão definidos.
- O design mostra "Ouvir novamente" na revisão, o que exige manter o áudio no navegador ou servi-lo pela API. Nenhuma das duas formas está definida.
