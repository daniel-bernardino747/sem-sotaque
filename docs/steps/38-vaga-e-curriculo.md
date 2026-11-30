# 38: A vaga, o currículo e o fim

## Objetivo

As telas onde a pessoa recebe o resultado: o currículo de uma vaga e o currículo geral, até o fim da sessão.

## Ler antes

- `docs/decisoes.md`: "O redesenho do app" (V1–V26)
- `docs/steps/34-prototipo-do-app.md`, com o protótipo aprovado e as notas
- `vaga.tsx`, `curriculo-da-vaga.tsx`, `resultado.tsx`, `espera.tsx`, `fim.tsx` e `fim-da-sessao.tsx`, em `src/app/casa/_telas/`
- `src/app/casa/curriculo/page.tsx`, `src/app/casa/vagas/[id]/page.tsx` e as rotas de PDF

## Fazer

1. **A vaga** (V10): as abas pelo teclado, o PDF, o mapa com "não coberto", as versões, o limite e "Apagar esta vaga".
2. **O currículo geral** (V11, primeira entrega da V26): o PDF, baixar, o Zoom, as versões antigas, "Gerar de novo" e o aviso de que o Corpus mudou. Sem currículo, a tela mostra o que falta (V6). O Zoom só lê o que já está guardado (`corpusDaSessao` e a última geração geral). Teste primeiro (`tdd`) a função que monta os três níveis:
   - **Carreira:** as experiências, da mais recente para a mais antiga; a pulada também aparece. Decida e anote onde ficam a formação e as histórias sem experiência.
   - **Experiência:** uma linha por história, em ordem de `forca`; no empate, primeiro a que tem bullet. A cor e o número seguem a ordem em que as histórias foram criadas, não a da tela. O subtítulo é o bullet da última versão **pronta** do currículo geral, achado pelo `source`, ou "Ainda sem bullet". As histórias ainda não têm nome curto: use a linha original ou o começo do enunciado, cortado, como faz `opcoesDaOferta`.
   - **Pontos:** os textos de `metrics`, com a origem (V13). Se um texto for longo demais para caber sob o ponto, proponha ao Daniel como mostrá-lo, **sem chamar o modelo**. Uma história sem resultado mostra isso, sem inventar um ponto. "Pode entrar" não existe nesta entrega.
   - **História:** o bullet, o enunciado inteiro, os números com a origem e a linha original. Para continuar, a pessoa vai para a Conversa (V6): nenhum botão promete abrir um ponto específico.
   - **Empresa confidencial:** siga a mesma regra de exibição das outras telas do app, sem mudar o nome público nem o do PDF.
   - **No celular,** cabem até 4 pontos (3 e o "+N" quando há mais); no computador, 8. Nomes não podem se encostar nem quebrar no meio da palavra.
3. **As esperas e os erros,** sem gerar nada só por abrir a tela, além do que já acontece hoje. A Clio aparece na espera, não no erro (V14).
4. **O fim da sessão,** com a indicação e o depoimento. As regras e os consentimentos deles não mudam.

## Fora do escopo

Candidaturas (18), ATS e qualquer mudança no banco, nos prompts, na geração ou no PDF. A segunda entrega da V26: os pontos separados e os títulos curtos (40); a Viagem, os pedidos e a conversa reaberta em um ponto (41).

## Pronto quando

- [ ] As abas da vaga funcionam pelo teclado, e nenhuma fala de ATS (teste).
- [ ] Número afirmado e número estimado se distinguem sem depender da cor (teste da marcação).
- [ ] O Zoom mostra o bullet da última versão pronta do currículo geral, ou "Ainda sem bullet", e as histórias seguem a força (teste).
- [ ] A cor e o número de uma história não mudam quando a força muda (teste).
- [ ] Abrir qualquer nível do Zoom não grava nada nem chama o modelo, e só mostra dados da própria Conta (teste).
- [ ] Sem currículo, a tela mostra o que falta e não começa uma geração (teste).
- [ ] O PDF abre e baixa no celular e no computador, e continua igual.
- [ ] Cada tela e cada estado deste passo conferidos a 360, 390 e 1300 px, em português e em inglês, com teclado e movimento reduzido, sem rolagem horizontal.
- [ ] Os textos novos têm o sim do Daniel nas duas línguas.
- [ ] `npm run typecheck`, `npm test` e `npm run build` passam, e o PR vai para a `spine/17`.

## Notas de implementação

## Achados
