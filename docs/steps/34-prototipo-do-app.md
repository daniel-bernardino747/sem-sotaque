# 34: O protótipo do app

## Objetivo

Um protótipo navegável do app logado com o visual da landing, para o Daniel aprovar antes de qualquer código (V17). Usa só pessoas, empresas e vagas inventadas, com o Rodrigo como persona.

## Ler antes

- `docs/decisoes.md`: "O redesenho do app" (V1–V26)
- `src/app/_landing/landing.css`, `textos.tsx` e as imagens em `public/clio/`
- As telas atuais em `src/app/casa/_telas/`: o que cada uma mostra em cada estado
- `PRODUCT.md`. O `DESIGN.md` descreve o visual antigo: dele valem só as regras de acessibilidade, de uma pergunta por vez e da origem dos números

## Fazer

1. **As telas:** Início, Conversa, Vagas, uma Vaga e Currículo, no celular (360 px) e no computador (1300 px), com a navegação funcionando.
2. **Os estados difíceis:** Início para quem está começando; Conversa com o teclado aberto, sem pergunta aberta e com "Terminei?"; Vagas antes de liberar e sem nenhuma vaga; a Vaga com "não coberto"; a espera; o erro; Currículo ainda sem versão.
3. **Conta,** e o consentimento sem menu.
4. **Português e inglês:** a troca de língua e o aviso de que a entrevista é em português (V23).
5. **As cores dos números** (V13), com o contraste de cada par medido.

## Fora do escopo

Código do app. Áreas novas (candidaturas, ATS, pitch, treino, rodada).

## Pronto quando

- [x] As telas e os estados acima podem ser abertos no protótipo, a 360 e a 1300 px, sem rolagem horizontal. (O teclado aberto só existe a 360 px.)
- [x] O contraste dos textos é AA, e o das bordas de controle, pelo menos 3:1. As medidas estão nas notas.
- [x] O Daniel aprovou o protótipo. O que mudou na conversa está nas notas.

## Notas de implementação

**Aprovado pelo Daniel em 2026-11-30, com os textos da interface em português e inglês.** Os textos legais em inglês não fazem parte da aprovação: ainda não foram escritos (V24, passo 39). O protótipo, os spikes e as ferramentas de conferência estão na branch descartável `spike/area-curriculo`, em `prototipos/redesenho/` (comece pelo `LEIA.md`). Ela é só para consulta: não a junte a nenhuma outra. O protótipo navegável também fica com ele, fora deste repo. É um app navegável só, e os outros quadros abrem esse app em cada tela, estado, largura e língua.

- **Contraste calculado pelas cores** (texto: 4,5 ou mais; borda de controle: 3 ou mais):
  - Texto: principal no fundo 15,2; suave no branco 6,8 e no fundo 5,7; verde no branco 6,5, no fundo 5,5 e no verde claro 5,6; branco no verde 6,5; texto no amarelo do número estimado 14,9; vermelho no branco 7,0 e no vermelho claro 5,9.
  - Borda: a da landing (`#c3c9d0`) tem só 1,7 no branco e não serve para campos e botões. O app usa `#747d88`: 4,2 no branco, 3,9 no cinza claro e 3,5 no fundo. A `#dce0e5` fica só nas divisões.
- **Mudança pedida pelo Daniel: "Deixe seu currículo mais forte" no lugar do "antes e depois"** (V11). O protótipo mostra as perguntas, a conversa aberta por uma delas, o aviso para gerar de novo e a tela sem perguntas. As perguntas são inventadas: falta decidir de onde elas vêm.
- **Spikes da teia (2026-11-30), descartáveis:** depois das perguntas ao lado do PDF, o Daniel quis mostrar os bullets ligados ao material, e não o documento. **A pergunta:** como a pessoa vê essas ligações e altera ou soma material? **A, Teia:** um bullet no centro, com o que o sustenta de um lado e o que pode entrar do outro. **B, Frase:** tocar num trecho do bullet mostra de onde ele veio. **C, Material:** tudo o que a pessoa contou, separado em "em uso", "pode entrar" e "falta contar". Falta o Daniel escolher; o motivo da escolha entra aqui. Depois dela, guardar os spikes numa branch descartável.
- **Segunda rodada (2026-11-30):** o Daniel escolheu a ideia da teia (A), mas ela ocupava espaço demais. Nas quatro versões compactas, cada nó tem um rótulo curto, e um único painel mostra os detalhes: **1, Rede** (tudo de uma vez); **2, Órbita** (um bullet no centro); **3, Metrô** (uma linha por bullet, e o item compartilhado cruza as linhas); **4, Ramos** (uma árvore que abre um bullet por vez). Falta escolher. **O rótulo curto também não existe no banco.**
- **Terceira rodada (2026-11-30):** o Daniel escolheu o Metrô e pediu ideias criativas em cima dele. Cada linha (um bullet) tem cor e número. **1, Mapa:** as linhas se cruzam numa estação compartilhada; o que está em uso fica de um lado, e o que pode entrar, do outro. **2, Viagem:** cada bullet passa pelas 4 paradas que o avaliador já confere (problema, contribuição, resultado e como a pessoa sabe); o que falta fica "em obras". **3, Embarque:** um painel de partidas em que o material embarca num bullet. **4, Rota da vaga:** quais linhas respondem aos pedidos da vaga; o que não está coberto é uma estação fechada. **5, Zoom:** carreira, experiência e estações. Falta escolher.
- **O Zoom venceu (2026-11-30).** Dentro da experiência, o Daniel pediu o bullet atual e mais forte como subtítulo de cada linha e um título curto em cada ponto, para não precisar clicar e descobrir o que ele é. No spike, o subtítulo é o bullet da versão mais recente do currículo geral: **o app não dá nota de força a cada bullet** (`forca` é da história). O Daniel confirmou: o subtítulo é esse bullet, e as linhas seguem a força da história. Se ainda não houver bullet, a linha diz "Ainda sem bullet".
- **Quarta rodada (2026-11-30), o Zoom com pouco, normal e muito material** (muito: 6 bullets com 30 pontos, mais uma história sem bullet com 2 pontos; 5 experiências na carreira). Uma linha mostra até 5 pontos no celular e 8 no computador. Se houver mais, mostra 4 ou 7 e um "+N", com o que pode entrar ou falta contar primeiro. A linha aberta mostra todos. No celular, a carreira fica na vertical. Testada só a lógica (pontos, "+N", ordem e navegação), não o visual. **Para o passo 38:** a cor e o número da linha precisam ser fixos por história; no spike, vêm da posição e mudariam com a força. O Daniel escolheu a Viagem para abrir a linha; do Embarque ficou só o botão "Pedir para usar".
- **O Zoom com a Viagem está no protótipo principal (2026-11-30)**, no lugar das perguntas ao lado do PDF. Cada ponto pertence a uma das 4 paradas ou a "Mais contexto": assim, nada aparece duas vezes. Cor e número são fixos por história.
- **O que o banco já liga:** bullet → uma história; história → números com origem, linha original e falas; experiência → contexto e tecnologias. **O que ele não guarda:** fatos separados dentro da história, qual trecho do bullet veio de qual fato e qual tecnologia entrou em qual bullet. Só a conversa e o import escrevem no Corpus.
- **A marca no topo é só a palavra "Clio".** O rosto aparece apenas onde a V14 permite.
- **Conferência visual (2026-11-30),** pedida pelo Daniel, com uma cópia local do protótipo num Chrome sem janela:
  - Os 42 quadros das páginas 1 a 3, cada um na sua largura (1300 ou 360 px): sem erro, rolagem horizontal, texto cortado ou alvo menor que 44 px. As capturas também foram olhadas, mas não todas. Depois da aprovação, mais 20 quadros a 1300 px (Conta, entrada, consentimento, aviso e estados) passaram na mesma conferência, e as capturas de todos foram olhadas.
  - Um roteiro de uso a 360 px, com 19 verificações: o zoom, os pedidos, a ida à conversa e a volta para a mesma história, a experiência pulada, a interface em inglês com o material em português e o foco visível na primeira parada do Tab.
  - **Corrigido:** títulos de pontos que se encostavam ou quebravam no meio da palavra no celular, o nome da história repetido, as bolinhas da legenda que faltavam na Viagem, a ordem dos números na carreira, o botão "Sair" estreito e o PDF da vaga, que aparecia dentro da página no celular (V10).
  - **No celular, cada linha mostra até 4 pontos** (3 e o "+N" quando há mais), não 5: com 5, os títulos se encostavam.
  - **Não conferido:** 390 px, a navegação inteira pelo teclado, leitor de tela e celular de verdade. O "teclado aberto" é uma simulação (passo 37).
- **Simplificado:** o envio do currículo é só um aviso, e o consentimento mostra o começo do v4 e um espaço para o resto. Em inglês, ele é só um espaço, porque a tradução ainda não foi aprovada (V24). Colar a vaga, enviar resposta, baixar PDF e apagar a conta não fazem nada.
- **Um texto que não estiver no protótipo aprovado** ainda precisa do sim do Daniel. Confira os nomes das situações das vagas com os do app no passo 36.

## Achados
