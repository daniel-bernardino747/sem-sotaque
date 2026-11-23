# 29: A landing da Clio

## Objetivo

A página de venda do passo 25 dá lugar à landing do protótipo aprovado pelo Daniel (`14-clio-avatar.html` e a versão em inglês): a caixa de entrada cheia de recusas, os rascunhos, o antes e depois de um bullet, a conversa com a Clio, o "por vaga", o "nenhum número inventado", as respostas que a pessoa quer receber, o que vem em breve e o preço. Em português na `/` e em inglês na `/en`, com o visual e o comportamento do protótipo.

**A página mostra o que o app ainda não faz.** A aba "Leitura do ATS" do "por vaga" (o que o filtro encontra, o "plantão" que vira "on-call") não existe no app; o pitch e o treino para a entrevista já saem marcados "em breve". **Esta landing não vai para produção antes de a leitura do ATS existir.** Por isso o passo fica `em andamento` depois do código pronto.

## Ler antes

- Os protótipos, inteiros: o CSS, a marcação e os scripts (fora deste repo, com o Daniel)
- `src/app/page.tsx` e `src/app/pagina-de-venda.test.ts` como estavam (o passo 25, item 4, e as notas dele)
- `src/app/layout.tsx` e o começo do `src/app/globals.css`: o que vale em todo `body`, `main`, `footer`, `h1`, `h2`, `p`, `a` e `button`
- A documentação do Next 16.1.6 instalado: `next/font/google`, `viewport` e `metadata` numa página

## Decisões

1. **O protótipo é a referência.** Marcação e nomes de classe ficam os mesmos, para o CSS vir como está. O que muda é só o que o app exige: os links reais, as fontes pelo `next/font`, o React no lugar dos scripts.
2. **O CSS da landing não vaza nem é vazado.** Um arquivo só, `src/app/_landing/landing.css`, com toda regra debaixo de `.landing`. O `:root` e o `body` do protótipo viram `.landing`, e o `html` vira `html:has(.landing)`. Um bloco de isolamento desfaz o que o `globals.css` põe em elemento puro.
3. **Páginas no servidor, o que mexe no cliente.** Cada script do protótipo vira um componente `'use client'` com `useEffect`, refs e estado. Nada de `dangerouslySetInnerHTML`.
4. **O texto é um objeto por língua** (`textos.tsx`). O que já é inglês nas duas (o anúncio, as linhas do currículo, os e-mails) fica uma vez só, nos componentes.
5. **O som é opcional, como no protótipo:** desligado até a pessoa tocar no botão ou em "Receber de novo", e inexistente com `prefers-reduced-motion`. Com movimento reduzido nada anima: a página aparece inteira.
6. **No `MODO=local`, `/` e `/en` mandam para a `/casa`**, como a página de antes.

## Fazer

1. As imagens da Clio em `public/clio/`.
2. `src/app/_landing/`: o CSS, as fontes, os textos, o shell no servidor e os componentes do cliente.
3. `/` em português e `/en` em inglês, com o `metadata`, o `viewport` claro e o redirecionamento do `local`.
4. O teste da página de venda reescrito para a landing nova, com a mesma intenção do anterior.

## Fora do escopo

A leitura do ATS (o passo que a destrava). O pitch e o treino. Trocar a marca do resto do app. Apagar a página antiga e o CSS dela do `globals.css` (ver "Achados").

## Pronto quando

- [x] `/` mostra a landing em português e `/en` em inglês, com as seções do protótipo e as âncoras dele.
- [x] A caixa de entrada, o antes e depois, a linha da conversa com os números I–III, a conversa, o "por vaga" com as abas, os e-mails de resposta, as pastas e a troca de língua se comportam como no protótipo.
- [x] Com movimento reduzido nada anima e o som não aparece; sem gesto, nenhum som toca.
- [x] Nenhuma outra página muda: toda regra do `landing.css` está debaixo de `.landing`.
- [x] Sem rolagem horizontal a 390 px, nas duas línguas.
- [x] "Assinar" do preço e todo "Entrar" vão para `/entrar`; termos, privacidade e código-fonte no rodapé.
- [x] O teste diz o preço e as condições, a promessa de nenhum número inventado e o rótulo de exemplo em cada bloco com empresa, vaga ou pessoa inventada.
- [x] `npm run typecheck`, `npm test` e `npm run build` passam.
- [ ] A leitura do ATS existe no app, e o Daniel decidiu os pontos de "Achados". Só então a landing vai para produção.

## Notas de implementação

**Em andamento: o código está pronto, a ida para produção espera a leitura do ATS.** Branch local `landing-clio`.

- **Arquivos:** `src/app/page.tsx` (PT) e `src/app/en/page.tsx` (EN) chamam `<Landing lingua>` de `src/app/_landing/landing.tsx`. Componentes do cliente: `caixa-de-entrada.tsx` (o script 1), `antes-depois.tsx` (3), `fio.tsx` (4a, a linha e os números), `conversa.tsx` (4b), `por-vaga.tsx` (5), `respostas.tsx` (7), `pastas.tsx` (a pasta atual) e `troca-de-lingua.tsx`. O som (`window.clioSom` no protótipo) é o `som.ts`, um objeto único por página. A contagem de não lidas, que aparece em três lugares, é um contexto (`contagem.tsx`). `linhas.tsx` e `lingua.ts` ficam fora dos arquivos `'use client'`: uma constante exportada de um módulo do cliente chega ao servidor como referência, não como valor.
- **Fontes:** Instrument Sans, Schibsted Grotesk e JetBrains Mono pelo `next/font/google` (`fontes.ts`), como `--l-*` no `.landing`. O Archivo e o Geist que o protótipo carrega não são usados por nenhuma regra e ficaram de fora. O SVG do "~30" usava o nome da fonte num atributo; agora usa `var(--font-display)` no `style`.
- **Isolamento do `globals.css`:** o `.landing` é uma `div`, então o `overflow-x:hidden` do `body` virou `overflow-x:clip` (com `hidden` a `div` vira contêiner de rolagem e a barra de cima deixa de grudar). O hover de botão do `globals.css` pinta a borda: o `.uv-tab:hover` e o `.uv-run:hover` ganharam `border-color` transparente. `html:has(.landing)` e `body:has(.landing)` pegam o cinza do fundo. O `viewport` da landing é claro (`themeColor` branco, `colorScheme: light`).
- **`lang`:** o `<html lang="pt-BR">` é do layout raiz; na `/en` o `.landing` leva `lang="en"`.
- **Sem piscar a caixa:** a página chega inteira (sem JavaScript, tudo aparece). Com JavaScript e movimento, as linhas da caixa esperam invisíveis, ocupando o lugar (`@media (scripting: enabled)`), até o cliente esvaziar a caixa; se o script não rodar, elas aparecem sozinhas em 3 s.
- **"Assinar":** o do preço vai para `/entrar`, como pedido. Os de cima (barra, pasta, herói) continuam indo para `#preco`, como no protótipo e como o selo de antes: o preço aparece antes do login. Decidir se ficam assim.
- **O preço** ganhou um espaço dentro do `<small>` ("R$ 99 por trimestre", não "R$ 99por trimestre" para o leitor de tela); a margem saiu para o espaço ficar com a mesma largura.
- **Testes:** `next/font/google` não existe fora do build. O `vitest.config.ts` aponta esse import para `src/next-font-google.vitest.ts`, para qualquer teste que renderize uma página com fonte (o `src/conta/modo-local.test.ts` também importa a `/`).
- **Para ver localmente:** o `next dev --webpack` (o conselho do passo 25) quebra hoje no `instrumentation.ts` (`node:child_process`, pelo `src/erros/requisicao.ts`), antes de qualquer página: não é deste passo. Usei `npm run build` e `npx next start -p 3005`. Conferido no Chrome: `/` e `/en` sem erro no console, a 390 px sem rolagem horizontal, e a 1300 px as pastas ao lado, a Clio por cima da caixa, a conversa tocando até a linha do currículo, os três números desenhados e o "por vaga" rodando sozinho.
- **"Veja mais" nos Agendados** (pedido do Daniel depois do protótipo): cada item abre um `<dialog>` nativo (`agendados.tsx`) com o texto, os passos do fluxo e uma animação (`animacoes.tsx`) que só roda com o modal aberto. As animações são fases num relógio (`useFases`), cada elemento entra com a classe `on`, e o ciclo recomeça a cada 10 s. O treino alterna a pergunta comportamental e a técnica. Com movimento reduzido, a animação vai direto ao quadro final. Os dialogs ficam depois da `ul.scheduled`, e não dentro dela, para os estilos de linha da lista não vazarem. O modal ocupa quase a tela toda e tem tamanho fixo (texto à esquerda, palco à direita; uma coluna só abaixo de 900 px), e a animação é desenhada a 640 px e ganha `zoom` para encher o palco, o mesmo em todas as fases, para nada mudar de tamanho enquanto toca. Os exemplos usam o Rodrigo e as empresas inventadas da página. O pitch e o treino ainda não existem: o texto diz isso no pé de cada modal.
- **A busca do topo virou "teste uma linha do seu currículo"** (pedido do Daniel): o campo, que era cenário (`aria-hidden`, "other candidates" e a contagem de não lidas), agora recebe uma linha do currículo e abre um painel com a linha marcada e o que a Clio perguntaria (`busca.tsx`). A leitura é de regras fixas, sem modelo e sem rede (`teste-de-linha.ts`, com testes): verbo que diz a tarefa e não o resultado ("implementei", "worked on"), adjetivo no lugar de número ("significativamente", "several"), porcentagem sem base (uma linha com "de X para Y" ou "from X to Y" tem base) e linha sem número que meça algo (ano e versão depois de nome com maiúscula, como "Java 17", não contam). Ela nunca sugere número, só pergunta. O botão é `type="button"`, porque o `globals.css` pinta o hover e o disabled de `button[type=submit]`; o Enter envia porque o form tem um campo só. Abaixo de 640 px a busca some, como o campo antigo.

## Achados

- **A marca:** a landing diz "Clio", com o avatar, e o resto do app diz "sem-sotaque" (a faixa, o título da aba, os e-mails). O `metadata` ficou `sem-sotaque`. Decidir antes de publicar.
- **O "rodar na sua máquina" ao lado da oferta:** o protótipo põe o link do código na coluna do preço. A página do passo 25 tinha decidido o contrário (só no rodapé, nunca ao lado da oferta), e o teste antigo protegia isso. O protótipo aprovado ganhou; confirmar com o Daniel.
- **As imagens da Clio** (`public/clio/`) vão para um repo público sob AGPL. Confirmar a origem e se podem ir com essa licença.
- **A página antiga ficou sem uso:** `src/app/capa.tsx`, `src/app/barra-assinar.tsx` e as seções "a home" e "a capa da home" do `globals.css` (o selo e a barra de assinar estão dentro da primeira). Ficaram para facilitar a volta enquanto esta não vai ao ar; apagar quando ela for.
- O "por vaga" mostra o "plantão" trocado por "on-call" e a nota "9 de 12": os dois dependem da leitura do ATS.
