# UC01: Criar conta

[Voltar ao índice](README.md)

## Identificação

| Campo | Valor |
|---|---|
| Ator principal | Visitante |
| Atores secundários | — |
| Objetivo | Criar uma conta no Expensa com e-mail e senha para começar a registrar gastos. |
| Fase | Fase 2 (tarefa A3) |

## Pré-condições

- O Visitante não tem sessão ativa.

## Gatilho

O Visitante abre `/criar-conta` ou toca em "Criar conta" na tela Entrar.

## Pós-condições

- **Sucesso:** existe um `USUARIO` com o e-mail informado, role `USUARIO`, plano `FREE`, status `ATIVO`, `tentativas_falhas = 0` e a senha guardada com bcrypt. As categorias padrão já valem para ele.
- **Falha:** nenhum `USUARIO` é criado.

## Fluxo principal

1. O sistema mostra o formulário "Criar sua conta" com os campos Nome completo, E-mail e Senha.
2. O Visitante preenche os campos e toca em "Criar conta".
3. O frontend valida os campos: todos obrigatórios, e-mail em formato válido, senha com no mínimo 8 caracteres.
4. O frontend envia os dados para a API, com o token CSRF.
5. A API valida os dados de novo e verifica que o e-mail não está cadastrado.
6. A API cria o `USUARIO` com role `USUARIO`, plano `FREE` e status `ATIVO`, com a senha em bcrypt via `DelegatingPasswordEncoder`.
7. A API responde com sucesso.
8. O sistema leva o Visitante para a tela Entrar ([UC02](UC02-entrar.md)).

## Fluxos alternativos

- **FA01, passo 1: já tem conta.** O Visitante toca em "Já tem uma conta?". O sistema abre a tela Entrar ([UC02](UC02-entrar.md)).

## Fluxos de exceção

- **FE01, passo 3: dados inválidos.** O frontend marca os campos com erro e não envia o formulário. Volta ao passo 2.
- **FE02, passo 5: e-mail já cadastrado.** A API recusa o cadastro. O sistema avisa que o e-mail já tem conta e oferece o caminho para Entrar. Volta ao passo 2.
- **FE03, passo 5: dados recusados pela API.** A API devolve os erros de validação. O sistema mostra os erros nos campos. Volta ao passo 2.
- **FE04, passo 4: sem conexão ou erro do servidor.** O sistema mostra uma mensagem de erro e mantém os dados digitados, exceto a senha.

## Regras de negócio

- [RN04](README.md#regras-de-negócio-transversais): o envio leva o token CSRF.
- [RN08](README.md#regras-de-negócio-transversais): as categorias padrão aparecem para o novo usuário sem nenhuma cópia.
- [RN10](README.md#regras-de-negócio-transversais): o e-mail é único na plataforma.
- **RN-UC01-1:** a senha tem no mínimo 8 caracteres (texto de ajuda da tela Criar Conta).
- **RN-UC01-2:** todo cadastro começa com role `USUARIO` e plano `FREE` (ARCHITECTURE.md, "Cadastro (onboarding)").

## Rastreabilidade

| Item | Valor |
|---|---|
| Telas | Criar Conta (mobile), App Web · Criar Conta |
| Rota | `/criar-conta` |
| Tarefa | A3 |
| Endpoint | a definir |
| Entidades | `USUARIO`, `ROLE`, `CATEGORIA` (padrão, só leitura) |
| Módulo do backend | `seguranca` |

## Pontos em aberto

- O endpoint de cadastro não está definido.
- Não está definido se o cadastro já abre a sessão (entra direto em `/app`) ou se leva para a tela Entrar. Este caso assume a segunda opção, que é a mais simples com a sessão por cookie.
- O design tem "Criar conta com Google", que está fora de escopo (ver o índice).
