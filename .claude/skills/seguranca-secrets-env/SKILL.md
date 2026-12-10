---
name: seguranca-secrets-env
description: Como tratar segredos e variáveis de ambiente no Expensa (.env, .env.example, application.properties, docker-compose.yaml). Use ao criar ou mudar variáveis, antes de commitar e ao revisar diffs que tocam configuração.
---

# Segredos e ambiente

## Regras

- **Nunca versionar segredo**: senha, chave de API de IA, token, `.env`, `.env.local`, chave privada. Só `.env.example` com valores de exemplo óbvios (`troque-esta-senha`).
- Configuração lê de variável de ambiente: `${POSTGRES_PASSWORD}` no `application.properties` e no `docker-compose.yaml`. Sem valor padrão para segredo (default só para coisas não sensíveis).
- Variáveis `VITE_*` **vão para o bundle e são públicas**. Nunca ponha segredo nelas.
- `.env.example` deve listar **todas** as variáveis usadas, com os mesmos nomes e valores padrão coerentes com o código (hoje divergem: o fallback do `application.properties` é `expensa-api-db`/porta 5433, o exemplo usa `expensa`/5432).
- Nome do exemplo do frontend: `.env.exemple` está com grafia errada; o padrão do projeto é `.env.example`. Renomear exige atualizar `fontes/frontend/CLAUDE.md` e `env.d.ts`.
- `application.properties` consta no `.gitignore` do backend mas é rastreado: não coloque segredo nele.

## Antes de commitar

```bash
git status --short
git diff --cached | rg -i "password|passwd|secret|api[_-]?key|token|BEGIN (RSA|PRIVATE)" 
git ls-files | rg "(^|/)\.env($|\.)"   # só .env.example deve aparecer
```

Se algum segredo real foi commitado: **considere-o vazio de sigilo**. Troque o segredo no provedor primeiro, depois remova do histórico se o time decidir.

## Revisão

- [ ] Nenhuma variável nova sem entrada no `.env.example`.
- [ ] Nenhum segredo em `docker-compose.yaml`, `Dockerfile`, workflows ou logs.
- [ ] Nenhuma `VITE_*` com dado sensível.
- [ ] Porta do Postgres não exposta em produção.
