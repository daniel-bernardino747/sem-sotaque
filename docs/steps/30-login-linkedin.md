# 30: Login com LinkedIn, o consentimento da rodada e a limpeza de 90 dias

## Objetivo

A fundação da rodada grátis (`docs/decisoes.md`, "A rodada grátis"): entrar com o LinkedIn, o direito a uma rodada por Conta do LinkedIn, o consentimento que diz o prazo de guarda e a tarefa que apaga, 90 dias depois, quem fez a rodada e não assinou. Sem a rodada em si (passo 31) nem a página e a porta de entrada (passo 32).

## Ler antes

- `docs/decisoes.md`: "A rodada grátis" (R1–R3, R11, R13), Q11, Q15, Q16, C6
- `CONTEXT.md`: Conta, Tester, Sessão, Arquivo do Corpus
- `src/conta/oauth.ts` e as rotas `src/app/api/auth/`: GitHub e Google pelo `arctic`
- `src/db/schema.ts`: `contas` (um provedor por Conta, `contas_provedor_id_no_provedor`), o enum `provedor`, `testers`, `sessoes`
- `src/conteudo/consentimento.ts` e o `consentimento-v4.md`; `src/conteudo/privacidade.md`
- `src/app/casa/_telas/apagar-dados.tsx` e o caminho de "Apagar meus dados"

## Decisões (grilling de 2026-11-23)

1. **LinkedIn pelo OpenID Connect** (escopos `openid profile email`), pelo provedor do `arctic`. O `idNoProvedor` é o `sub`. Nada além de nome, e-mail e foto: a experiência vem da pessoa, no passo 31 (R1).
2. **A rodada é da Conta do LinkedIn, uma vez** (R2): uma coluna marca quando a rodada foi usada; GitHub e Google nunca a têm.
3. **Sem ligar contas** (R3). A tela de entrada ganha "Fez a rodada grátis? Entre com o LinkedIn".
4. **O consentimento da rodada** (R11) é um texto próprio, versionado como os outros: o que é guardado, quem mais lê (Anthropic e TypeSafe, como no v4), o prazo de 90 dias sem Assinatura, o aviso por e-mail e o Arquivo do Corpus.
5. **A limpeza** (R11): 90 dias depois da rodada, sem Assinatura, a Conta e tudo dela somem pelo mesmo caminho de "Apagar meus dados". Uma Assinatura em qualquer momento cancela a limpeza.
6. **Só no `MODO=hospedado`** (R13): no `local`, o botão do LinkedIn não aparece e as rotas dão 404.

## Fazer

1. **O provedor:** `linkedin` no enum `provedor` (migração), as rotas de início e de callback como as do GitHub e do Google, e as variáveis `LINKEDIN_CLIENT_ID` e `LINKEDIN_CLIENT_SECRET` no `.env.example` e no README. Teste primeiro (`tdd`), como o `rotas-oauth.test.ts`.
2. **O direito à rodada:** a coluna (por exemplo `rodada_usada_em` na Sessão ou na Conta: escolha e explique nas notas) e uma função `podeFazerRodada(conta)`. Teste.
3. **O consentimento da rodada:** o texto novo em `src/conteudo/`. **O texto espera o sim do Daniel** (como nos passos 26 e 27): escreva a proposta nas notas e não suba sem ele. O mesmo vale para a mudança na política de privacidade (o LinkedIn como forma de entrar, o prazo de 90 dias, o serviço de e-mail).
4. **O e-mail transacional:** o app não tem (Q11). Proponha nas notas o serviço (onde fica o dado, o que ele guarda, o custo) e **espere o sim do Daniel antes de integrar**. O aviso de 7 dias leva o link para baixar o Arquivo do Corpus.
5. **A limpeza:** uma tarefa agendada (como o app agenda hoje, ou proponha) que acha as Contas com rodada há 90 dias e sem Assinatura, manda o aviso aos 83 dias e apaga aos 90. Teste com o relógio controlado.
6. **O painel:** quantas Contas entraram pelo LinkedIn, quantas fizeram a rodada e quantas foram apagadas pela limpeza (sem dado de pessoa).

## Fora do escopo

A rodada em si e os tetos (31). A página da rodada e a porta de entrada na landing (32). Ligar contas de provedores diferentes. Ler perfil pela URL.

## Pronto quando

- [ ] Entrar com o LinkedIn cria a Conta com o `sub`, e entrar de novo cai na mesma Conta (teste).
- [ ] `podeFazerRodada` é verdadeiro uma vez só para a Conta do LinkedIn e nunca para GitHub ou Google (teste).
- [ ] A limpeza avisa aos 83 dias e apaga aos 90 quem não assinou, e não toca em quem assinou (teste com o relógio controlado).
- [ ] No `MODO=local`, o botão não aparece e as rotas dão 404 (teste).
- [ ] O texto do consentimento, a política e o serviço de e-mail têm o sim do Daniel.
- [ ] `npm run typecheck` e `npm test` passam.

## Notas de implementação

## Achados
