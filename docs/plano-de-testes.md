# Plano de testes ponta a ponta (Playwright)

Os testes abrem o app num navegador de verdade e usam a API simulada (MSW). Não precisam do backend.

## Como rodar

Em `fontes/frontend`:

```bash
pnpm install
pnpm exec playwright install chromium webkit   # uma vez por máquina
pnpm test:e2e                                  # todos os testes
pnpm test:e2e --project=web                    # só um formato: web, android ou iphone
pnpm test:e2e:ui                               # interface para ver e depurar
```

No Linux, o WebKit (projeto `iphone`) pode pedir bibliotecas do sistema: `sudo pnpm exec playwright install-deps webkit`.

O Playwright sobe o próprio servidor na porta 5174. O relatório fica em `playwright-report/`.

No GitHub, o workflow `testes-frontend` roda tudo isso nos PRs que mexem no frontend. Se falhar, baixe o artefato `relatorio-playwright` na página da execução.

## Formatos

| Projeto | Aparelho emulado | Layout do app |
|---|---|---|
| `web` | Desktop Chrome | web |
| `android` | Pixel 7 | celular |
| `iphone` | iPhone 15 (WebKit) | celular |

Emulação não substitui um aparelho real, principalmente no iPhone.

## Regras para escrever testes

- Um arquivo por fluxo em `fontes/frontend/e2e/`, com nome em kebab-case e final `.spec.ts`.
- Localize elementos pelo que a pessoa vê: papel, rótulo e texto. Evite classes CSS.
- Não use espera fixa (`waitForTimeout`). Use `expect(...)`, que espera sozinho.
- Antes de interagir, espere os dados carregarem. A linha "Carregando…" pode contar como resultado.
- Cada teste começa limpo. Os dados do mock ficam na página: **recarregar (`page.goto`) apaga o que o teste criou**. Depois de gravar algo, navegue clicando.
- O mock começa logado. Para testar deslogado, use `comecarDeslogado`, de `e2e/sessao.ts`.
- O mês atual muda os dados de exemplo. Se um teste depender de valores ou datas, fixe o relógio com `page.clock`.
- Quando web e celular tiverem passos diferentes, use `isMobile` no teste, ou separe em dois testes.

## Etapas

Comece pela etapa 1 e só avance com a anterior passando nos três formatos.

| Etapa | Arquivo | O que verificar | Situação |
|---|---|---|---|
| 0 | | Instalação e configuração | Feita |
| 1 | `entrar.spec.ts` | Rota protegida, campos vazios, senha errada, volta à tela pedida | Feita (web, android e iphone) |
| 1 | `criar-conta.spec.ts` | Cadastro com sucesso, campos vazios, senha curta, e-mail já cadastrado | Feita (web, android e iphone) |
| 2 | `navegacao.spec.ts` | Barra inferior no celular, menu lateral na web, tela cheia na gravação, página não encontrada | Feita (web, android e iphone) |
| 3 | `inicio.spec.ts` | Total do mês e limite, últimas despesas, filtro por categoria, busca, atalhos, mês vazio | Feita (web, android e iphone) |
| 3 | `despesas.spec.ts` | Lista no celular e tabela na web, busca, filtros, troca de mês, CSV, estados vazios | Feita (web, android e iphone) |
| 4 | `registrar-por-voz.spec.ts` | Gravar, revisar, salvar, descartar, validação, atalho Espaço, microfone bloqueado, sem suporte, sem conexão | Feita em web e android; no iphone, só sem suporte e sem conexão |
| 5 | `orcamento.spec.ts` | Uso da meta e das categorias, salvar, cancelar, valor inválido, mês sem meta, copiar mês anterior, link do Início | Feita (web, android e iphone) |
| 6 | `erros-da-api.spec.ts` | Falha ao carregar e ao salvar, sessão expirada, login sem rede e com muitas tentativas, erro da IA | Feita (web, android e iphone; erro da IA só em web e android) |
| 7 | `.github/workflows/testes-frontend.yml` | Lint, build e testes a cada PR que mexe no frontend | Escrita; falta a primeira execução no GitHub |

### Pontos a investigar

- **Voz no iPhone:** web e android gravam com o microfone falso do Chromium (`MICROFONE_FALSO` no `playwright.config.ts`). O WebKit do Playwright no Linux não tem `MediaRecorder`, então a gravação no iPhone precisa de teste manual num aparelho real.
- **Erros da API:** `e2e/mock-da-api.ts` troca a resposta de uma rota durante o teste (`simularResposta`) e desfaz (`restaurarMock`). Falta testar a falha do `/me` na abertura do app, que acontece antes de dar para trocar o mock.
- **PWA (A6):** o service worker do app pode conflitar com o do MSW. Rode a suíte quando a A6 for feita.

## Defeitos encontrados

| Onde | Defeito | Teste |
|---|---|---|
| Entrar e Criar conta | No primeiro envio com erro, o foco fica no botão; só vai para o campo no segundo. Causa: `form-entrar.tsx` e `form-criar-conta.tsx` procuram `[aria-invalid=true]` antes de o React atualizar a tela. | `criar-conta.spec.ts`, marcado com `test.fail` |
| Gravação no celular (`/app/registrar`, `/confirmar`, `/sucesso`) | Há um `<main>` dentro de outro: o `AppShell` já tem um, e `registrar-celular.tsx`, `registrar-confirmar.tsx` e `registrar-sucesso.tsx` criam outro. HTML inválido, confunde leitores de tela. | Sem teste próprio; `registrar-por-voz.spec.ts` contorna com `first()` |
| Início | Quando `/orcamento` falha, mostra "Sem limite para este mês", como se não houvesse meta. O mesmo texto aparece enquanto o orçamento carrega. A tela de Orçamento trata a falha corretamente. | `erros-da-api.spec.ts`, marcado com `test.fail` |

## O que estes testes não cobrem

Como a API é simulada, eles não provam que o backend cumpre o contrato nem que um usuário não acessa dados de outro. Isso fica nos testes do backend.
