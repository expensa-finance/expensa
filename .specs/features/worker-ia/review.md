# Review

O que foi feito faz o que o pedido e o plano pedem. Os quatro commits depois de `c26255b` (`a0f79e1`, `a57aaad`, `ec0e5e7`, `5d942b4`) cobrem o texto, o áudio, as falhas e o worker. A alteração não commitada é só a linha `**Review:**` do plano. Não há tela nova: a superfície do plano não muda rota nenhuma, e `.specs/features/worker-ia/captures/` não existe, então não há inventário de captura. Não subi a aplicação e não alterei dados.

Cada resposta citada em `## Answers` está no código: modelos `gpt-transcribe` e `gpt-6-luna`; a lista de `## Must never` (chave só no worker, rascunho falso fora do perfil `ia`, sem transação criada pela IA, texto do usuário só entre `<mensagem>` e `</mensagem>`, erros fixos, log sem o conteúdo, no máximo 3 chamadas, 429 `insufficient_quota` definitivo, rascunho só se a mensagem ainda está `PROCESSANDO`); rascunho com o campo nulo quando falta só valor ou só descrição, e `ERRO` quando faltam os dois; os três textos de erro; `ProcessadorFalso` sem perfil e OpenAI com `SPRING_PROFILES_ACTIVE=ia`. A Q6 deixa o áudio real para depois.

`docker compose config` com um `.env` de rascunho (`OPENAI_API_KEY=sk-x`, modelos do `.env.example`) mostra a chave só no `worker`, o `app` com perfil `api` e porta, e o `worker` sem porta, os dois dependentes do `db` saudável. `OPENAI_LOG` não aparece.

## Findings

Nenhum.

## Notes

- Critério 23 (áudio real na tela Confirmar despesa) não foi executado: a Q6 deixou a chave para depois, e não há captura para inventariar.
- `dataHora` ilegível, com `Z` ou offset, ou fora da janela (366 dias para trás, 1 para a frente) vira `relogio.instant()` na gravação, não o `criadoEm` da mensagem.
- `formaPagamento` só aceita o nome exato do enum (`pix` fica nulo); o nome da categoria compara sem acento e sem maiúsculas.
- 422 da transcrição cai no texto de configuração, sem nova tentativa; o plano só trata 400 da transcrição como erro de leitura.
- O teto de 4 execuções está no perfil `worker`; o perfil `ia` sozinho não define `worker-count`.
- Probe: `docker compose config` com `OPENAI_API_KEY=sk-x` e sem `IA_MODELO_*` devolve `IA_MODELO_CHAT: ""` e `IA_MODELO_TRANSCRICAO: ""` no worker; o padrão do Spring não entra se a variável existe vazia. O `.env.example` preenche os dois.
- Sem o perfil `ia`, o `spring.config.import` do `.env` ainda carrega `OPENAI_API_KEY` no processo local; nenhum modelo da OpenAI é criado.
- O `PLAN.md` pedia idioma `pt` e timeout de cerca de 30 s; o plano aprovado trocou pelo prompt em português, sem o campo `language`, e por 20 s, e o código segue o plano.
