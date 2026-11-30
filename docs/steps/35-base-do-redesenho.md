# 35: A base: tokens, menu, Conta e as duas línguas

## Objetivo

A fundação das telas novas: tokens e componentes usados pela landing e pelo app, o menu, a Conta e a troca de língua.

## Ler antes

- `docs/decisoes.md`: "O redesenho do app" (V1–V26)
- `docs/steps/34-prototipo-do-app.md`, com o protótipo aprovado e as notas
- `src/app/globals.css`, `src/app/layout.tsx`, `src/app/marca.tsx` e `src/app/_landing/landing.css` (o bloco de isolamento)
- `src/app/casa/_telas/moldura.tsx`, `casa.tsx` e `apagar-dados.tsx`
- `src/conta/servidor.ts`, `src/sessao/tela.ts` e `src/conteudo/consentimento.ts`
- A documentação do Next instalado: `cookies`, layouts e `metadata`

## Fazer

1. **Tokens e componentes** (V12, V13, V18): cores, tipos, botões, campos, cartões, etiquetas e avisos, usados pela landing e pelo app. A landing continua igual, exceto onde a V13 muda a marca dos números.
2. **O menu** (V2, V7, V8): embaixo no celular e à esquerda no computador, com a área atual marcada (`aria-current`). Não aparece na conversa no celular, nem no consentimento ou sem Assinatura.
3. **A Conta** (V3), em `/casa/conta`. Apagar e baixar o Corpus continuam acessíveis sem Assinatura, e apagar também antes do consentimento. Teste primeiro (`tdd`) as permissões de cada ação.
4. **A língua** (V22, V25): o cookie, o botão PT/EN, o começo em inglês para quem vem da `/en`, o `lang` da página e os textos nas duas línguas. Teste: sem cookie, com cookie, com valor inválido, e textos sem tradução.
5. **A versão do aceite com a língua** (V24): as regras que hoje leem `v1` a `v4` e `rodada-*` passam a entender o sufixo da língua. Teste primeiro, incluindo `v2-en`, `v4-en`, `rodada-v1-en` e as versões já gravadas: **nenhum aceite existente muda de sentido**. Confira também as consultas SQL que comparam a versão, como a da limpeza da rodada em `src/db/rodada.ts`.

## Fora do escopo

Redesenhar o conteúdo das outras telas. Traduzir a entrevista. Os textos legais em inglês (39).

## Pronto quando

- [ ] Landing e app usam os mesmos tokens.
- [ ] O menu, com a área atual marcada, aparece onde deve e some onde deve (teste).
- [ ] Apagar e baixar o Corpus funcionam nos estados da V3 (teste).
- [ ] A língua segue as regras da V22, e um texto sem tradução falha no teste.
- [ ] Os aceites em inglês permitem o mesmo que os em português, e os aceites já gravados não mudam de sentido (teste).
- [ ] Cada tela e cada estado deste passo conferidos a 360, 390 e 1300 px, em português e em inglês, com teclado e movimento reduzido, sem rolagem horizontal.
- [ ] Os textos novos têm o sim do Daniel nas duas línguas.
- [ ] `npm run typecheck`, `npm test` e `npm run build` passam, e o PR vai para a `spine/17`.

## Notas de implementação

## Achados
