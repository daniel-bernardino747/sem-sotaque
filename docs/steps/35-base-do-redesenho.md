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

- [x] Landing e app usam os mesmos tokens.
- [x] O menu, com a área atual marcada, aparece onde deve e some onde deve (teste).
- [x] Apagar e baixar o Corpus funcionam nos estados da V3 (teste).
- [x] A língua segue as regras da V22, e um texto sem tradução falha no teste.
- [x] Os aceites em inglês permitem o mesmo que os em português, e os aceites já gravados não mudam de sentido (teste).
- [ ] Cada tela e cada estado deste passo conferidos a 360, 390 e 1300 px, em português e em inglês, com teclado e movimento reduzido, sem rolagem horizontal.
- [ ] Os textos novos têm o sim do Daniel nas duas línguas.
- [x] `npm run typecheck`, `npm test` e `npm run build` passam, e o PR vai para a `spine/17`.

## Notas de implementação

Os PRs dizem o que foi conferido em cada tela, com os números e os limites. Aqui ficam só as notas que servem a quem mexer no código depois.

**Em andamento.** Falta a aprovação dos textos e a conferência completa, que fica para a #37 e a #38. Cada PR lista o que ficou de fora: em geral, celular de verdade, leitor de tela e parte dos estados.

**Onde está cada prova:** tokens em `src/app/_landing/landing.css.test.ts`; menu e rodapé em `casa/_telas/moldura.test.ts`; as ações da Conta em `src/conta/conta.test.ts`; baixar o Corpus em `casa/_telas/sem-acesso.test.ts` e `casa/exportar/exportar.test.ts`; a língua em `src/app/layout.test.ts`, `src/app/en/entrar/entrar.test.ts`, `src/app/_lingua/escolha-de-lingua.test.ts` e `src/lingua/`; os aceites em `src/conta/aceite.test.ts` e nos testes de `src/conteudo/`.

**Testes em várias worktrees (PR #40, #19):**
- Um teste que conta ou varre o banco inteiro usa um banco só dele: `urlDerivada`, `criarBanco`, `migrar` e, no fim, `apagarBanco`. Siga o `src/db/erros-painel.test.ts`. Os outros olham só as linhas que criaram.
- Ids inventados usam `randomUUID`, nunca só `Date.now()` e um contador.
- O limite de tempo é de 30 s por teste e 60 s por hook, porque o Postgres é o mesmo para todas as worktrees.

**A versão do aceite com a língua (PR #41, #22):**
- As listas de permissão dizem quem **entra**, não quem fica de fora. Uma versão desconhecida não libera o avaliador, a leitura nem os erros anteriores a 13/11/2026.
- Use `comLingua` para gravar e `separarLingua` para ler. No SQL, use `emCadaLingua` ou `PREFIXO_DA_RODADA`. Português não leva sufixo: nunca grave `v4-pt`.
- A tela e o SQL do novo aceite do v1 precisam concordar. Se não, a resposta não é gravada, e a pergunta volta sempre.
- Um texto novo só entra em `COM_AVALIADOR` se citar a TypeSafe, e em `COM_ERROS` se citar os erros. A tradução de um texto que já está na lista não entra de novo.

**A moldura e a Conta (PR #42, #20):**
- O texto da confirmação de apagar é o que o app já mostrava. O do protótipo é mais curto.
- "Baixar meu Corpus" leva a `/casa/exportar`, que avisa sobre empresas confidenciais, e só aparece para quem tem Corpus.
- "Pode ler" aparece com o consentimento em dia, mesmo sem Assinatura. Quem ainda deve um consentimento só pode desligar.
- Com o menu à vista, abrir uma área não grava nada.

**As duas línguas (PR #45, #21):**
- A trava (`INGLES`) é lida a cada pedido, e o cookie também, mesmo com ela fechada. Assim, o build não congela a trava na página. Por isso, todas as páginas são montadas a cada pedido.
- `escolherLingua` não pede login, porque o botão também fica na entrada. Ela só grava a preferência neste navegador.
- Começar em inglês pela `/en` vale como escolha.
- `src/cookie.ts` existe para o layout da raiz não carregar o código do banco só para ler a língua.
- **O inglês continua desligado.** Ele depende da #35.

**A landing (PR #50, #23):**
- `comNumeros` marca os números dos modais: `~N` é estimado, e o afirmado vem do campo `afirmado`, em `textos.tsx`. Se o texto mudar, atualize também esse campo.
- O vitest só roda `*.test.ts`. Um `.test.tsx` seria ignorado, sem aviso.

**A limpeza (#36):** `MolduraNova` agora se chama `Moldura`. "Pode ler" sempre volta para a Conta. O `layout.tsx` da raiz define o `viewport` claro de todas as páginas, e o painel define o dele. O `<body>` não tem mais `lang`: cada moldura, a landing, os textos legais e o painel dizem a própria língua.

### A conferir

- **Textos:** os que estão fora do protótipo, nos PRs #42 e #50. O português dos modais da landing mudou: "você disse" virou "estimado".
- **Textos legais:** os termos dizem que "Gerenciar assinatura" fica no rodapé, e a política, o consentimento v4 e o texto de "Pode ler" falam de controles "na sua página". Hoje, tudo isso fica na Conta. Os consentimentos já aceitos não mudam. O Daniel decide se os termos e a política mudam.
- **As regras do "Pode ler" antes do consentimento e no `MODO=local`:** a decisão está no PR #42.
- **O aceite das vagas e a permissão do depoimento** não guardam a versão nem a língua do texto (PRs #41 e #54). O Daniel precisa decidir isso antes de oferecer esses textos em inglês.
- **Um `rodada-*` desconhecido** continua contando como texto da rodada, como antes (PR #41).
- **Antes de ligar o inglês:** a política precisa falar do cookie da língua. O Daniel decide se ele pode ser gravado antes do login, para quem vem da `/en`, e se 1 ano é um bom prazo.
- **Na landing:** "~2 min" no pitch, as falas e citações sem marca, os outros usos do amarelo e do verde, e o espaço a mais na frase do "depois" (PR #50).

## Achados

- **Os exemplos da landing nem sempre batem com o Rodrigo de `scripts/personas.ts`,** embora a página diga que os números são os que ele deu no teste. As diferenças estão no PR #50. O PR #52, aberto contra a `main`, trata desse texto.
- **`--r` tem dois usos na landing:** o canto dos cartões e o giro de cada e-mail, em `respostas.tsx`. Hoje não afeta nada. Um `c-cartao` dentro desses e-mails teria um canto inválido.
- **Cores com transparência na landing:** algumas sombras, o fundo dos modais e o risco do "antes" ainda repetem cores dos tokens em `rgb()` ou `rgba()`. O teste só vê hexadecimal.
- **O antes e depois da landing:** as etiquetas cobrem parte do texto em telas pequenas. Na lista, a origem depende da posição: trocar a ordem dos textos trocaria as marcas.
- **Títulos de página:** com o inglês ligado, um título só em português (como "Painel · Clio") fica marcado como inglês, porque o `<title>` segue a língua da página.
- **O `<html lang>` da landing** segue a língua do app, não a da página. O conteúdo diz a língua certa.
- **O teste de textos não vê** uma palavra só igual nas duas línguas, o que está dentro de funções ou JSX, nem textos fora de `_textos/`.
- **O Postgres local aceita 100 conexões.** Com três suítes ou mais ao mesmo tempo, o limite pode ser atingido (`too many clients`). Isso ainda não aconteceu.
- **Uma `TEST_DATABASE_URL` sem a palavra `test`,** em minúsculas, no nome do banco agora é recusada (PR #40).
- **Resolvidos depois:** "Apagar meus dados" só na Conta (#47), e o envio do aceite sem ligação com o texto mostrado (PR #61).
