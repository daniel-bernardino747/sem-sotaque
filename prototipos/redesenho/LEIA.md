# Protótipo do redesenho (passo 34)

**Branch descartável: não junte com a `main` nem com a `spine/17`.** Guarda o protótipo aprovado e os spikes que levaram a ele. O código do app é escrito do zero nos passos 35 em diante, a partir das decisões V1–V26 em `docs/decisoes.md`, na `main`. O trabalho está dividido na issue #17.

Todas as pessoas, empresas, vagas e números são inventados.

## A pergunta e a resposta

**Como a pessoa vê os bullets de uma experiência ligados ao material que os sustenta, e altera ou soma material?**

| Rodada | Arquivos | O que se aprendeu |
|---|---|---|
| 1 | `Spike*`, `spike.css` | Entre teia, frase e material, a teia foi a preferida. Ela ocupava espaço demais |
| 2 | `Teia*`, `teia.css` | Entre rede, órbita, metrô e ramos, todos compactos, venceu o metrô |
| 3 | `Metro*`, `metro.css` | Entre mapa, viagem, embarque, rota da vaga e zoom, venceu o zoom, com o bullet em cada linha e o nome em cada ponto |
| 4 | `Zoom*`, `zoom.css` | O zoom foi testado com pouco e muito material. Cada linha mostra até 4 pontos no celular (com 5, os nomes se encostavam) |

**Aprovado em 2026-11-30:** `Main.dc.html` (o app inteiro), `Curriculo.dc.html` (o zoom com a Viagem) e `clio.css`. Os outros arquivos `Pc*`, `Cel*`, `Est*`, `Ent*` e `En*` abrem o `Main` em cada tela, estado, largura e língua. O `canvas.json` diz o tamanho e a página de cada um.

## Como abrir

Os arquivos são do editor de protótipos do Claude e precisam do motor dele (`support.js`), que não está aqui por ser de terceiros. O rosto da Clio, pedido em `/_blob/f9bb9525ae6deec079d4de4180864306`, é o `public/clio/clio-rosto.webp`.

Para conferir sem o editor: copie `project/` para uma pasta, ponha nela o motor como `support.js` e o rosto em `_blob/`. Depois, rode `node ferramentas/quadros.mjs <pasta> <saída> page:telas` (erros, rolagem, cortes, alvos e capturas) e `node ferramentas/uso.mjs <pasta> <saída>` (o roteiro de uso). Os dois precisam do Python e do Chrome, no caminho padrão do Windows.
