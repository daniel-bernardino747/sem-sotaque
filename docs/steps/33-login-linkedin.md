# 33: Login com LinkedIn (opcional)

**Adiado em 2026-11-30.** O app do LinkedIn exige uma Página de empresa, que ainda não existe. Nenhum passo depende deste: a rodada grátis usa o login com GitHub e Google (30).

## Objetivo

Mais uma forma de entrar, o LinkedIn, ao lado do GitHub e do Google.

## Antes de começar

- A Página de empresa no LinkedIn e o app no LinkedIn Developers, verificado pela página, com o produto "Sign In with LinkedIn using OpenID Connect".
- As URLs de retorno: `$APP_URL/api/auth/callback/linkedin`, em dev e em produção.
- `LINKEDIN_CLIENT_ID` e `LINKEDIN_CLIENT_SECRET` no `.env`.

## Ler antes

- `docs/decisoes.md`: "A rodada grátis" (R1–R3), Q11
- `docs/steps/30-fundacao-da-rodada.md`, com as notas
- `src/conta/oauth.ts` e as rotas `src/app/api/auth/`
- `src/db/schema.ts`: `contas` e o enum `provedor`

## Decisões

1. **OpenID Connect** (escopos `openid profile email`), pelo provedor do `arctic`. O `idNoProvedor` é o `sub`. Nada além de nome, e-mail e foto.
2. **A regra da rodada não muda** (R2): uma por Conta e por e-mail, também para quem entra pelo LinkedIn.
3. **Sem ligar contas** (R3).

## Fazer

1. `linkedin` no enum `provedor` (migração), as rotas de início e de callback como as do GitHub e do Google, e as variáveis no `.env.example` e no README. Teste primeiro (`tdd`), como o `rotas-oauth.test.ts`.
2. O botão na tela de entrada, só com as variáveis preenchidas.
3. A política de privacidade ganha o LinkedIn como forma de entrar. **O texto espera o sim do Daniel.**

## Fora do escopo

Ler o perfil pela URL. Ligar contas de provedores diferentes.

## Pronto quando

- [ ] Entrar com o LinkedIn cria a Conta com o `sub`, e entrar de novo cai na mesma Conta (teste).
- [ ] Um e-mail que já fez a rodada por outro login não faz outra pelo LinkedIn (teste).
- [ ] Sem as variáveis, o botão não aparece. No `MODO=local`, as rotas levam para `/casa`, como as dos outros provedores (teste).
- [ ] A mudança na política tem o sim do Daniel.
- [ ] `npm run typecheck` e `npm test` passam.

## Notas de implementação

## Achados
