# 36: Início e Vagas

## Objetivo

O Início mostra o próximo passo, e Vagas ganha uma página própria.

## Ler antes

- `docs/decisoes.md`: "O redesenho do app" (V1–V26)
- `docs/steps/34-prototipo-do-app.md`, com o protótipo aprovado e as notas
- `src/app/casa/_telas/casa.tsx`, `vistos.tsx`, `vaga-nova.tsx`, `colar-vaga.tsx` e `confirmar-vaga.tsx`
- `src/db/vagas.ts` e as rotas em `src/app/casa/vagas/`

## Fazer

1. **O Início** (V2): o próximo passo certo para cada estado da Sessão, a Cobertura e as Vagas recentes. Teste primeiro qual é o próximo passo em cada estado.
2. **Vagas** (V4, V5), em `/casa/vagas`: a lista, a lista vazia e o que falta para liberar (P5). "Achei uma vaga" continua com o mesmo aceite e as mesmas regras.
3. **A entrada da vaga:** colar, confirmar e os estados de leitura e de erro.

## Fora do escopo

A tela de uma vaga pronta (38). Status das candidaturas (18).

## Pronto quando

- [x] O Início mostra o próximo passo certo em cada estado (teste).
- [x] `/casa/vagas` mostra a lista, a lista vazia e o que falta para liberar. Ela só mostra as vagas da própria Conta (teste).
- [x] Abrir o Início ou Vagas não muda a Sessão (teste).
- [ ] Cada tela e cada estado deste passo conferidos a 360, 390 e 1300 px, em português e em inglês, com teclado e movimento reduzido, sem rolagem horizontal.
- [ ] Os textos novos têm o sim do Daniel nas duas línguas.
- [x] `npm run typecheck`, `npm test` e `npm run build` passam, e o PR vai para a `spine/17`.

## Notas de implementação

Os PRs dizem o que foi conferido em cada tela, com os números e os limites. Aqui ficam só as notas que servem a quem mexer no código depois.

**Em andamento.** Falta a aprovação dos textos e a conferência completa, que fica para a #37 e a #38. Cada PR lista o que ficou de fora: em geral, celular de verdade, leitor de tela e parte dos estados.

**Onde está cada prova:** o próximo passo, nas 28 combinações, em `src/sessao/proximo-passo.test.ts`; "não muda a Sessão" vale para abrir `/casa` (`inicio.test.ts`) e `/casa/vagas` (`vagas.test.ts`). Para `/casa/vagas/nova`, veja os Achados.

**Vagas (PR #51, #25):**
- As situações na tela são os quatro estágios do banco (`lendo`, `leitura_falhou`, `lida` e `confirmada`). "Currículo pronto" e "Gerando o currículo", do protótipo, não entraram.
- Use `vagasAbertas` para mostrar uma tela: ela não grava. `vagasLiberadas` faz a mesma conta e grava.
- O aceite das vagas fica todo em português, até com a interface em inglês, e guarda só a data.
- As actions devolvem um código, e a tela escolhe o texto. Assim, um erro já aberto também muda de língua.
- Recarregar durante a leitura não começa outra. A proteção fica na memória do servidor. O PR conferiu isso também no build de produção.
- O cargo e os requisitos levam a língua do anúncio. Se ela não for português nem inglês, é `lang=""` (desconhecida).
- Um erro ao conferir a vaga desmarcava os "Já usei" que a pessoa tinha marcado. Agora eles continuam marcados.

**Início (PR #56, #24):**
- **A liberação das Vagas (P5), aprovada pelo Daniel:** `vagas_liberadas_em` é gravado na mesma transação que muda a Cobertura ou entrega o currículo geral, e não mais ao abrir o Início. A regra dos 70% não mudou, e não houve migração. A regra é conferida antes e depois da mudança: uma sessão já liberada, mas sem a data, não fecha quando a Cobertura cai.
- `mudandoACobertura` trava primeiro a linha da sessão, com `NO KEY UPDATE`. Com `FOR UPDATE`, ela poderia entrar em deadlock com `apagarVaga`. Isso vem da leitura do código: não há teste com as duas ao mesmo tempo.
- **Encerrada não quer dizer sem `assunto`.** O plano pode guardar a oferta de parar, um bloco ou uma história já respondida. O Início segue a regra de `retomar`.
- "Contar algo novo" continua no Início, também durante a entrevista e com uma pergunta aberta.
- Os avisos do nome e da política continuam em português, até a #35.

**A limpeza (#36):** Vagas usa as peças comuns `c-rosto`, `c-centro` e `c-barra`.

### A conferir

- **Textos:** os que estão fora do protótipo, nos PRs #51 e #56.
- **"A vaga pede 1 coisas" e "1 já estão"** já apareciam em português. Com o sim do Daniel, agora é "1 coisa" e "1 já está".
- **O mesmo estado, com textos diferentes:** com a conversa terminada e o currículo ainda por sair, o Início dizia "Falta o seu currículo", e a Conversa, "Falta gerar o seu currículo". O Daniel escolheu os da Conversa. Em português, as duas telas têm o mesmo título e "Ir para o currículo". O inglês ainda é diferente (#35).

## Achados

- **A porcentagem pode contradizer "o que falta".** Antes do primeiro plano, a tela calcula a Cobertura pelo Corpus, mas a liberação das Vagas conta 0. Já era assim, e o Daniel decide se a regra muda.
- **Abrir `/casa/vagas/nova` ainda pode gravar a liberação,** com `vagasLiberadas`. Agora, isso só acontece numa sessão antiga cuja Cobertura ainda não mudou. Trocar por `vagasAbertas` parece seguro, porque `colarVaga` também grava, mas a mudança estava fora da issue.
- **A regra de liberação (`portao`) não separa o plano nem a geração do currículo geral dos de uma vaga.** Já era assim. Isso só importaria para quem tem uma vaga e não tem a data, e `colarVaga` grava a data antes de criar a vaga.
- **O erro de hidratação #418 do React** apareceu uma vez no console, em três execuções do roteiro do PR #51, sem uma tela identificada. Ninguém conseguiu repetir. Em outro teste, com a CPU mais lenta, um formulário enviado com a página ainda carregando deu `Connection closed` uma vez em quatro. A #37 deve ficar de olho.
- **O cargo digitado pela pessoa** também recebe a língua do anúncio, porque o banco não guarda quem o escreveu.
- **Resolvido na #24:** a liberação não depende mais de abrir uma tela.
