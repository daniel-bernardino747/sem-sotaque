# 43: A experiência como no currículo

## Objetivo

Na tela da experiência (`/casa/curriculo/<experiência>`), cada história aparece como no currículo: o número na cor dela, o bullet inteiro e os números salvos marcados dentro do próprio bullet (V27). Hoje, a mesma coisa aparece três vezes: o nome da história, o bullet e o rótulo do ponto.

## Ler antes

- `docs/decisoes.md`: "O redesenho do app" (V11, V13, V26 e V27), e a regra "nenhum número sem origem"
- As notas do passo 38
- O spike na branch `spike/zoom-linha`: a variante `c` de `src/app/casa/_telas/prototipo-linha.tsx`, aberta em `/prototipo-linha?variante=c`, com dados inventados e sem login. **O código do spike não vai para a `main`:** ele foi escrito sem testes e serve só de referência
- `src/app/casa/_telas/zoom.tsx` e `zoom.css`, `src/curriculo/zoom.ts` (`Historia`, `Ponto`, `rotuloDoPonto`) e `src/app/casa/_textos/zoom.ts`

## Fazer

1. **Uma função pura que marca os números de um bullet** a partir dos pontos da história, testada primeiro (`tdd`). Ela devolve os trechos do bullet, cada número com a origem do ponto de onde veio, e a lista dos pontos com número que o bullet não diz. Casos para testar:
   - o mesmo número escrito de outro jeito: "from ~15 to 5–7 min" no bullet e "15 → 5–7 min" no ponto; "10,000" e "10.000"; o `~` de um estimado
   - um número do bullet que não está em nenhum ponto **fica sem marca:** marcar é dizer de onde veio
   - um ponto sem número (`qualitativo`) não marca nada e não vai para "Fora do bullet"
   - dois pontos com o mesmo número; um número que é parte de outro ("15" dentro de "15 s" e de "150")
   - um bullet com mais de um ponto e uma história com mais de um bullet
2. **A linha da história na tela da experiência,** no lugar de nome, bullet e trilho: o número na cor da história, os bullets (`lang="en"`) com as marcas e, se houver, "Fora do bullet" com o texto inteiro de cada ponto. Sem bullet: "Ainda sem bullet" e o nome da história. A história inteira continua levando à tela dela: o link tem um alvo de pelo menos 44 px, e o nome lido no leitor de tela é o número e o nome da história.
3. **A legenda abaixo do cartão** passa a explicar só as marcas que aparecem (afirmado e estimado). Sem marca na tela, ela não aparece.
4. **O que fica sem uso** na tela da experiência (`Trilho`, `Mais`, `Rotulo`, `CABEM`, `quantosNaLinha` e o CSS deles): apague o que nenhuma outra tela usar. O passo 41 o recupera do git, se precisar. Se `rotuloDoPonto` ficar sem uso, ele sai com os testes dele.
5. **Os textos** novos ("Fora do bullet" e o nome do link), em PT e EN lado a lado, em `_textos/zoom.ts`. **O texto de tela novo espera o sim do Daniel.**
6. A 360 e a 1300 px, com uma experiência de muitas histórias, um bullet longo, uma história sem bullet e uma sem resultado.

## Fora do escopo

As telas da carreira e da história. Os pontos com título curto, a Viagem e os pedidos (40 e 41). Avisar quando um número do bullet não tem ponto: isso vai para os Achados, se valer a pena.

## Pronto quando

- [x] Na tela da experiência, nenhuma história mostra a mesma frase duas vezes.
- [x] Todo número marcado vem de um ponto salvo, com a origem dele, e um número sem ponto fica sem marca (teste).
- [x] O mesmo número escrito de outro jeito é marcado, e os pontos que o bullet não diz aparecem em "Fora do bullet" (teste).
- [x] A história inteira leva à tela dela, com alvo de 44 px e nome lido pelo leitor de tela.
- [ ] O Daniel aprovou os textos novos, a 360 e a 1300 px. Os textos ("Fora do bullet:" / "Not in the bullet:" e "História N: " / "Story N: ") foram aprovados em 2026-12-05; falta ele ver a tela.
- [x] `npm run typecheck` e `npm test` passam.

## Notas de implementação

- **As marcas:** `marcarBullet(bullet, pontos)` e `foraDoBullet(bullets, pontos)`, em `src/curriculo/zoom.ts`, comparam números pelo valor, não pelo texto. Um separador antes de três dígitos separa milhar ("10.000" e "10,000"); qualquer outro é o decimal ("1,5" e "1.5"). "k" e "mil" valem mil, e "mi", "milhão", "milhões" e "million" valem um milhão. Cada número é comparado sozinho, então "15" nunca marca "150". Depois, "5–7" vira uma marca só, e o "~" antes de um estimado entra na marca dele. Unidade não é comparada: "15 s" e "15 min" marcam igual.
- **A origem:** um número dito por mais de um ponto fica com a origem do primeiro, na ordem em que os pontos foram salvos. Um ponto `qualitativo` nunca marca nada nem vai para "Fora do bullet".
- **"Fora do bullet":** um ponto fica fora quando nenhum dos números dele aparece em nenhum bullet da história. Numa história sem bullet, aparecem todos os pontos com número, abaixo de "Ainda sem bullet — <nome>".
- **O link:** o `<a>` fica no `<h2>`, com o número (`aria-hidden`) e o nome em `c-oculto`. O `::after` cobre a história inteira, como na linha de antes. A legenda mostra só as origens que aparecem marcadas na página.
- **Saiu:** o trilho da tela da experiência (`Trilho`, `Mais`, `Rotulo`, `CABEM`), `quantosNaLinha`, `rotuloDoPonto`, o campo `Ponto.rotulo`, os testes e o CSS deles. O passo 41 os recupera do git (`8f1e2eb` é o último commit com eles), se precisar.
- **Para ver sem login:** a página `/prototipo-linha` da branch `spike/zoom-linha`, sem o `variante`, renderiza a tela com dados inventados. Usei uma cópia dela, sem commit, a 1300 px e num iframe de 360 px: o banco de dev local estava atrás do schema da `main`.

## Achados

- Um bullet pode dizer "~40" quando o ponto salvo é afirmado ("40"). A marca fica sem o "~", e o til aparece fora dela. Vale conferir na geração se o bullet pode pôr "~" num número afirmado.
- "1.2M", "2x" e porcentagens escritas por extenso não são comparadas. Se aparecerem nos bullets de verdade, a regra de `valorDe` ganha os casos.
