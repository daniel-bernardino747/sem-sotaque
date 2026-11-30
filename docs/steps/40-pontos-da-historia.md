# 40: Os pontos da história

## Objetivo

A base da segunda entrega da área Currículo (V11, V26): cada história ganha um título curto e pontos separados, cada um na sua parada, com a situação e a origem. Ainda sem mudar a tela.

## Ler antes

- `docs/decisoes.md`: "O redesenho do app" (V11, V13, V23, V26), decisão 9, P6, P7 e C1–C8
- As notas dos passos 34 e 38, e o protótipo em `prototipos/redesenho/`, na branch `spike/area-curriculo`
- `CONTEXT.md`: Corpus, Accomplishment, Metric, Âncora, Linha Original, Avaliador
- `src/db/schema.ts` (`accomplishments`, `metrics`, `decisoes_avaliador`), `src/avaliador/` (`Visto`, `objetivoDeAccomplishment`, `checkpoint`) e `src/interrogatorio/ferramentas.ts`
- `src/arquivo-do-corpus/`, `apagarSessao` e `src/llm/precos.ts`, com a skill `claude-api`

## Antes de programar: decidir com o Daniel

1. **O que é um ponto,** e como ele se relaciona com o enunciado e com `metrics`. **Nenhum número pode existir em dois lugares e divergir.**
2. **De onde vêm os pontos e os títulos curtos:** da própria conversa (as ferramentas que já gravam), de uma chamada nova ao modelo ou da pessoa. Um ponto só diz o que está no Corpus, e um número nunca perde a origem.
3. **Quando os pontos são refeitos** depois que a história muda, sem perder o que a pessoa já pediu ou corrigiu.
4. **As histórias que já existem:** separar só quando a pessoa abrir, de uma vez ou só as novas. Abrir a tela não pode gastar sem ela saber.
5. **Como saber o que está em uso.** Hoje, um bullet só aponta para a história inteira.
6. **As 4 avaliações:** onde ficam, quando são refeitas e o que significa "ainda não avaliada", que não é o mesmo que "em obras".

## Fazer

1. **Um spike de medição** com pessoas inventadas, para responder às perguntas 2 e 5: pontos sem fato inventado, números com origem, títulos que cabem em cerca de 80 px e o custo por história. **É chamada paga: diga o custo estimado ao Daniel e espere o sim antes de rodar.** O resultado vai para as notas.
2. **A gravação escolhida,** com migração, e o caminho das histórias que já existem. Teste primeiro (`tdd`).
3. **As 4 avaliações,** gravadas por história.
4. **Apagar e levar os dados:** os pontos somem em "Apagar meus dados". Decida se entram no Arquivo do Corpus. Se entrarem, o formato ganha uma versão nova, e os arquivos antigos continuam funcionando.
5. **Privacidade:** se o modelo receber algo novo ou em outro momento, confira o consentimento e a política. **Se for preciso mudar um texto, ele espera o sim do Daniel.**

## Fora do escopo

A Viagem, os pedidos, a conversa reaberta em um ponto e qualquer mudança de tela (41). Dar nota de força a cada bullet.

## Pronto quando

- [ ] As decisões acima e a medição, com o custo por história, estão nas notas, e o Daniel aprovou o caminho.
- [ ] Nenhum ponto tem número sem origem, e um número corrigido não fica com o valor antigo em outro lugar (teste).
- [ ] As histórias que já existem seguem o caminho escolhido sem perder nada (teste).
- [ ] As 4 avaliações ficam guardadas, e "ainda não avaliada" não aparece como "em obras" (teste).
- [ ] "Apagar meus dados" apaga os pontos, e os Arquivos do Corpus antigos continuam funcionando (teste).
- [ ] `npm run typecheck` e `npm test` passam.

## Notas de implementação

## Achados
