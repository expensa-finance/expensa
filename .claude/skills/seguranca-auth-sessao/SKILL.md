---
name: seguranca-auth-sessao
description: Regras de autenticação, sessão, CSRF e isolamento entre usuários do Expensa (cookie de sessão, sem JWT, usuario_id sempre da sessão). Use ao mexer em login, cadastro, guardas de rota, Spring Security, repositórios ou qualquer endpoint que leia dados do cliente.
---

# Autenticação, sessão e isolamento

Fonte: `ARCHITECTURE.md` seções 4 e 5.

## Regras do backend

- **Sessão por cookie** (Spring Session JDBC). **Não usar JWT** nem guardar token em `localStorage`.
- Senha com bcrypt via `DelegatingPasswordEncoder`. Nunca logar senha, hash ou cookie.
- Bloqueio após 5 tentativas erradas de login. Mensagem de erro igual para "usuário não existe" e "senha errada".
- **CSRF ligado** com `CookieCsrfTokenRepository`. Não desabilitar `csrf()` para "facilitar" testes.
- Autorização por role (`USUARIO`, `ADMIN`) com `@PreAuthorize`. `ADMIN` não lê lançamentos de clientes.
- **Anti-IDOR:** o `usuario_id` vem **sempre** da sessão: o controller o recebe com `@AuthenticationPrincipal` e passa o `usuarioId` aos serviços como parâmetro. Nunca do corpo, da URL ou de header. Não criar um contexto próprio (`ThreadLocal`/`ScopedValue`).
  - Repositórios das tabelas do cliente recebem o usuário: `findByIdAndUsuarioId`, nunca `findById` sozinho.
  - Ao gravar, o serviço preenche `usuario_id` com o valor da sessão e ignora o que vier no DTO.
  - Jobs do worker recebem `usuarioId` como parâmetro e o repassam aos mesmos serviços.
- Recurso de outro usuário responde 404 (não 403), para não revelar que existe.

## Regras do frontend

- `src/utils/api.ts` usa `withCredentials` e envia `X-XSRF-TOKEN` lido do cookie `XSRF-TOKEN`. Mantenha `VITE_BACKEND_BASE_URL` vazio (mesma origem).
- `RotaProtegida` e `RotaVisitante` (`components/layout/guardas.tsx`) são **conveniência de UX, não segurança**. A barreira real é o backend; nunca confie só no guarda.
- Não guarde dados sensíveis em `localStorage`/`sessionStorage`. Sessão fica no cookie `HttpOnly`.
- No logout, grave `null` na query de sessão e limpe o cache do TanStack Query.
- Nunca renderizar HTML vindo da API com `dangerouslySetInnerHTML`.

## Checklist de revisão

- [ ] Todo endpoint novo exige autenticação (ou está explicitamente liberado e justificado).
- [ ] Toda consulta nas tabelas `transacao`, `mensagem`, `categoria` filtra por `usuario_id` da sessão.
- [ ] Nenhum DTO de entrada aceita `usuarioId`.
- [ ] CSRF continua ativo; métodos que mudam estado são POST/PUT/PATCH/DELETE.
- [ ] Teste cobrindo "usuário A não acessa dado do usuário B".
