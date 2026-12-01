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

- [x] As abas da vaga funcionam pelo teclado, e nenhuma fala de ATS (teste).
- [x] Número afirmado e número estimado se distinguem sem depender da cor (teste da marcação).
- [x] O Zoom mostra o bullet da última versão pronta do currículo geral, ou "Ainda sem bullet", e as histórias seguem a força (teste).
- [x] A cor e o número de uma história não mudam quando a força muda (teste).
- [x] Abrir qualquer nível do Zoom não grava nada nem chama o modelo, e só mostra dados da própria Conta (teste).
- [x] Sem currículo, a tela mostra o que falta e não começa uma geração (teste).
- [ ] O PDF abre e baixa no celular e no computador, e continua igual.
- [ ] Cada tela e cada estado deste passo conferidos a 360, 390 e 1300 px, em português e em inglês, com teclado e movimento reduzido, sem rolagem horizontal.
- [ ] Os textos novos têm o sim do Daniel nas duas línguas.
- [x] `npm run typecheck`, `npm test` e `npm run build` passam, e o PR vai para a `spine/17`.

## Notas de implementação

Os PRs dizem o que foi conferido em cada tela, com os números e os limites. Aqui ficam só as notas que servem a quem mexer no código depois.

**Em andamento.** Falta a aprovação dos textos e a conferência completa, que fica para a #37 e a #38. Cada PR lista o que ficou de fora: em geral, celular de verdade, leitor de tela e parte dos estados.

**O que ficou sem marcar, e por quê:** abrir e baixar o PDF num celular de verdade (#38). Os testes mostram que as rotas entregam os mesmos bytes e conferem de quem é o PDF, mas usam um PDF falso.

**Onde está cada prova:** as abas em `abas-da-vaga.test.ts` e `vaga.test.ts`; a marcação dos números e os níveis em `zoom.test.ts`, em `casa/_telas/`; as regras do mapa em `src/curriculo/zoom.test.ts`; o que falta, as gerações e o PDF em `casa/_telas/curriculo.test.ts`. "Não grava nada" vale quando nenhuma geração ficou perdida: a página do currículo ainda retoma uma geração que o servidor perdeu, como antes.

**O Zoom (PR #53, #31):**
- `montarZoom` (`src/curriculo/zoom.ts`) monta os três níveis. Não grava nem chama o modelo.
- **Formação e cursos** ficam numa lista própria, abaixo da carreira. **As histórias sem experiência** ficam em `/casa/curriculo/outras`.
- A força ainda não avaliada conta como média, como na Cobertura. A carreira vai da mais recente para a mais antiga. Um trabalho só é "atual" se a pessoa confirmou ou se o currículo diz isso.
- "Pulada" só aparece num emprego que a pessoa pulou e que não tem histórias.
- **O texto sob um ponto** só tem palavras inteiras, até 28 caracteres, e um número nunca é cortado. O resultado inteiro aparece na história e chega inteiro ao leitor de tela. Se uma estimativa foi salva sem `~`, a tela o acrescenta, sem mudar o dado.
- `c-afirmado` e `c-estimado` marcam o resultado inteiro, porque a origem é dele.
- Os ids do endereço são procurados só no mapa da própria Sessão. Um id que não está nele dá 404.

**O currículo geral e o fim (PR #54, #32):**
- **Abrir a página não começa nada novo.** Como antes, ela só retoma uma geração que o servidor perdeu.
- O "antes e depois" saiu do app. O componente está em `src/app/admin/_antes-depois.tsx`.
- Só há um "Gerar de novo" por vez. O formulário do topo tem "Salvar e gerar outra versão".
- `SaidaDaSecao` só fecha a Sessão se a pessoa rolou até o fim ou pôs o foco nele. Sem isso, abrir e sair num monitor alto já encerraria a Sessão. Esse caso foi conferido só no navegador.
- O consentimento do depoimento fica em português, mesmo com a interface em inglês.
- Uma classe `clio-*` só pode ter regra própria num arquivo (`estilos.test.ts`).

**Uma vaga (PR #55, #30):**
- Os dois painéis das abas ficam na página, um deles escondido. O que foi marcado ou digitado continua lá ao trocar de aba.
- Um pedido atendido só pela lista de tecnologias é coberto (`linhaNaPagina`).
- Até haver um currículo, "Conversar sobre esta vaga" é o botão principal, se houver pergunta. Depois de salvar, a tela abre a aba do próximo passo.
- A conversa da vaga só abre pelo botão, e só se houver pergunta em aberto.
- "Apagar esta vaga" fica fora das abas e leva a `/casa/vagas`.
- O PDF só aparece na página a partir de 900 px e sem toque.

**A limpeza (#36):** o mapa e o fim usam `c-oculto`.

### A conferir

- **Textos:** os que estão fora do protótipo, nos PRs #53, #54 e #55.
- **Um resultado longo sob um ponto:** a proposta está no PR #53, com a imagem `docs/imagens/pontos-da-historia.png`. Ela fica no repositório até o Daniel responder.
- **Uma empresa confidencial citada no texto da própria pessoa** (PR #53): a tela troca o nome da empresa pela descrição pública, mas não muda o que a pessoa escreveu, que aparece **só para ela mesma**, como nas outras telas. O Daniel decide se isso basta.
- **Quem fala (V15), decidido na #70:** o Daniel aprovou, em 01/12/2026, seis frases nas duas línguas, agora com "o Daniel" no lugar de "eu": o PDF não encontrado, o aviso de teste, o limite de versões da vaga, a indicação, o reembolso e o cartão. O inglês continua desligado, e o do reembolso e o do cartão ainda dependem da #35. **Continuam como estavam:** os textos de consentimento, incluindo o "comigo" do depoimento, que é o Daniel; os termos, a política e as propostas de `docs/propostas/`; e as frases em que a Clio fala do próprio trabalho, como "Eu não abro o link". **Falta decidir** quem fala em "Recebi o seu pagamento" ("I got your payment"), que não mudou.
- **PDF e versões durante uma geração ou depois de um erro** (#65): decidido. O Daniel aprovou em 30/11/2026 que eles continuem à vista, no currículo geral e na vaga. `VersoesProntas` (`casa/_telas/versoes.tsx`) os mostra depois da espera ou do erro. Só falta o sim dele para a frase nova, "O que está aqui ficou pronto antes e não inclui a versão nova." ("What’s here was ready before and doesn’t include the new version.").
- **"Não coberto" com "nada do que você me contou mostra isso":** a história pode existir e ter ficado fora da página. **Decidido em 30/11/2026 (#64):** o texto agora diz "nenhuma linha deste currículo mostra isso". A regra não mudou. Falta conferir o inglês.
- **A mensagem pronta do WhatsApp** continua em português no app em inglês, e "this job's interview" pode parecer a entrevista com a empresa.
- **Diferenças do protótipo:** o mapa também aparece sem uma versão pronta; na vaga, as abas continuam no erro, e o formulário para conferir fica em "O que a vaga pede". Veja os PRs.

## Achados

- **Uma estimativa pode ser salva sem `~`:** a gravação não exige o sinal. O Zoom só resolve isso na tela.
- **No limite de 3 gerações de uma vaga,** a dica ainda pode dizer "gere de novo". Já era assim.
- **Sem `CONTATO_WHATSAPP`,** "Chamar o Daniel no WhatsApp" abre um e-mail. Já era assim.
- **Campos de texto longos no celular:** com o Tab, a parte de baixo do campo pode ficar atrás do menu. A linha do cursor continua visível. `scroll-margin-bottom` não resolveu.
- **Sem JavaScript, as abas da vaga não trocam.** Antes, tudo ficava numa página só. No currículo geral, um erro no topo volta com o formulário fechado depois da primeira versão. Pela leitura do código, isso já era assim.
- **O PDF que existe no banco, mas não é encontrado:** esse estado não tem teste nem foi aberto no navegador.
- **Resolvido na #29:** "Ir para a Conversa" abre a tela da conversa parada, em vez de levar ao Início.
