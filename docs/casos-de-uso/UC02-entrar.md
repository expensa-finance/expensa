# UC02: Entrar

[Voltar ao índice](README.md)

## Identificação

| Campo | Valor |
|---|---|
| Ator principal | Visitante |
| Atores secundários | — |
| Objetivo | Abrir uma sessão autenticada para usar o Expensa como Usuário. |
| Fase | Fase 2 (tarefa A3); guarda de rotas na Fase 1 (tarefa B1) |

## Pré-condições

- O Visitante tem uma conta criada ([UC01](UC01-criar-conta.md)).
- O Visitante não tem sessão ativa.

## Gatilho

O Visitante abre `/entrar`, ou tenta abrir uma rota de `/app` sem sessão e a guarda de rotas o leva para `/entrar`.

## Pós-condições

- **Sucesso:** existe uma sessão no Spring Session JDBC ligada ao usuário, o navegador tem o cookie de sessão e o cookie `XSRF-TOKEN`, e `tentativas_falhas` volta a 0.
- **Falha:** nenhuma sessão é criada. Em senha errada, `tentativas_falhas` aumenta em 1 e, na quinta, `bloqueado_ate` é preenchido.

## Fluxo principal

1. O sistema mostra a tela "Bem-vindo de volta" com os campos E-mail e Senha.
2. O Visitante preenche os campos e toca em "Entrar".
3. O frontend valida que os dois campos estão preenchidos e envia as credenciais para a API, com o token CSRF.
4. A API busca o `USUARIO` pelo e-mail.
5. A API verifica que a conta não está bloqueada (`bloqueado_ate` vazio ou no passado) e que o status é `ATIVO`.
6. A API compara a senha com o `senha_hash` (bcrypt).
7. A API zera `tentativas_falhas`, cria a sessão e devolve o cookie de sessão.
8. O frontend chama `GET /api/me` para obter nome, e-mail, role e plano.
9. O sistema leva o Usuário para a Visão geral (`/app`, [UC06](UC06-consultar-visao-geral.md)), ou para a rota que ele tentou abrir antes.

## Fluxos alternativos

- **FA01, passo 1: não tem conta.** O Visitante toca em "Não tem uma conta?". O sistema abre o [UC01](UC01-criar-conta.md).
- **FA02, gatilho: já tem sessão.** Ao abrir `/entrar` com sessão válida (`GET /api/me` responde com sucesso), o sistema leva direto para `/app`.

## Fluxos de exceção

- **FE01, passo 4 ou 6: credenciais inválidas.** Se a senha está errada, a API soma 1 em `tentativas_falhas`. Nos dois casos (e-mail inexistente ou senha errada), a API responde com a mesma mensagem genérica, sem dizer qual dos dois falhou. O sistema mostra "E-mail ou senha inválidos". Volta ao passo 2.
- **FE02, passo 6: quinta tentativa errada.** A API preenche `bloqueado_ate` e recusa o acesso. O sistema informa que a conta está bloqueada temporariamente.
- **FE03, passo 5: conta bloqueada.** Enquanto `bloqueado_ate` estiver no futuro, a API recusa o acesso mesmo com a senha certa. O sistema mostra a mesma mensagem do FE02.
- **FE04, passo 5: conta suspensa.** Com status `SUSPENSO`, a API recusa o acesso. O sistema informa que a conta está suspensa.
- **FE05, passo 3: sem conexão ou erro do servidor.** O sistema mostra uma mensagem de erro e mantém o e-mail digitado.

## Regras de negócio

- [RN04](README.md#regras-de-negócio-transversais): sessão por cookie e CSRF.
- **RN-UC02-1:** depois de 5 tentativas erradas, a conta fica bloqueada até `bloqueado_ate` (ARCHITECTURE.md, seção 4).
- **RN-UC02-2:** a mensagem de erro de credenciais não revela se o e-mail existe.
- **RN-UC02-3:** só contas com status `ATIVO` entram.

## Diagrama de sequência

```mermaid
sequenceDiagram
    autonumber
    actor V as Visitante
    participant FE as React
    participant API as api (Spring Security)
    participant DB as PostgreSQL

    V->>FE: E-mail e senha, toca em Entrar
    FE->>API: Credenciais (cookie XSRF-TOKEN + header X-XSRF-TOKEN)
    API->>DB: Busca usuario por e-mail
    alt bloqueado, suspenso ou senha errada
        API->>DB: Soma tentativas_falhas (e preenche bloqueado_ate na 5a)
        API-->>FE: 401 com mensagem genérica
        FE-->>V: Mostra o erro
    else credenciais válidas
        API->>DB: Zera tentativas_falhas e cria a sessão (Spring Session JDBC)
        API-->>FE: 200 + cookie de sessão
        FE->>API: GET /api/me
        API-->>FE: Nome, e-mail, role, plano
        FE-->>V: Abre /app
    end
```

## Rastreabilidade

| Item | Valor |
|---|---|
| Telas | Entrar (mobile), App Web · Entrar |
| Rota | `/entrar` |
| Tarefas | A3 (tela), B1 (guarda de rotas), B2 (`api.ts` com cookie e CSRF) |
| Endpoints | login a definir; `GET /api/me` |
| Entidades | `USUARIO`, `ROLE`, sessão (Spring Session JDBC) |
| Módulo do backend | `seguranca` |

## Pontos em aberto

- O endpoint de login e o tempo de bloqueio (quanto tempo depois da quinta tentativa) não estão definidos.
- O tempo de expiração da sessão não está definido.
- O design tem "Entrar com Google", "Esqueci a senha" e "Lembrar de mim", que estão fora de escopo (ver o índice).
