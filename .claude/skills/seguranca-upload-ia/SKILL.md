---
name: seguranca-upload-ia
description: Regras seguras para upload de áudio, foto e PDF e para o uso de IA (Spring AI) no Expensa. Use ao mexer em POST /api/mensagens, no worker, em src/schemas/mensagem.ts ou na gravação de voz do frontend.
---

# Upload e IA

Fluxo (ARCHITECTURE.md): `POST /api/mensagens` (multipart) → fila no banco → worker com Spring AI → **rascunho** → o usuário confirma → vira `transacao`.

## Upload (backend)

- **Allowlist de tipo** por conteúdo, não só pela extensão ou pelo `Content-Type` enviado: áudio (`audio/webm`, `audio/mp4`, `audio/ogg`), imagem (`image/jpeg`, `image/png`, `image/webp`), `application/pdf`. Detecte pelos magic bytes (por exemplo Apache Tika) e rejeite o resto com 415.
- **Limite de tamanho** (`spring.servlet.multipart.max-file-size` e `max-request-size`) e de duração do áudio. Rejeite com 413.
- Nome de arquivo gerado pelo servidor (UUID). Nunca usar o nome enviado em caminho de disco (path traversal).
- Arquivos fora do diretório servido publicamente; leitura só pelo dono (`usuario_id` da sessão).
- Não executar nem interpretar o conteúdo além do necessário. PDF: extrair texto, sem seguir links nem scripts.
- Limite de requisições por usuário (rate limit) nesse endpoint, porque cada chamada custa dinheiro de IA.

## IA

- **Chave de API** (OpenAI/Gemini) só por variável de ambiente. Nunca no frontend, no repositório ou em log.
- **Prompt injection:** o texto do usuário e o conteúdo de PDF/foto são dados, não instruções. Peça saída estruturada (JSON com schema) e valide com Bean Validation antes de usar.
- A IA **nunca grava direto** em `transacao`: só cria rascunho. A confirmação é do usuário.
- Valide a saída: valor positivo, data plausível, categoria que existe e pertence ao usuário ou é padrão.
- Não envie à IA mais do que o necessário (sem e-mail, senha ou dados de outras contas).
- Tratar falha e timeout da IA com status de mensagem (`ERRO`) e mensagem em pt-BR, sem vazar o erro do provedor.

## Frontend

- `getUserMedia` só em HTTPS ou `localhost`; peça o microfone só quando a pessoa tocar em gravar.
- Escolha o formato com `MediaRecorder.isTypeSupported` e envie o `mimeType`.
- Valide tipo e tamanho no cliente **só como UX**; o servidor revalida.
- Service worker nunca guarda `/api/*` em cache.
