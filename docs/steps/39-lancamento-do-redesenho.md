# 39: As outras telas, a limpeza e o lançamento

## Objetivo

Fechar o redesenho e publicar tudo de uma vez.

## Ler antes

- `docs/decisoes.md`: "O redesenho do app" (V1–V26)
- `docs/steps/34-prototipo-do-app.md`, com o protótipo aprovado e as notas
- As notas dos passos 35 a 38
- `src/app/_documento.tsx`, os termos, a política e os consentimentos em `src/conteudo/`
- `src/app/error.tsx`, `global-error.tsx`, `not-found.tsx`, `apagado/`, `casa/configuracao/`, `casa/exportar/` e `admin/`
- `DESIGN.md`, `PRODUCT.md` e `docs/deploy.md`

## Fazer

1. **As telas que faltam** (V16). O painel só recebe o necessário para continuar legível.
2. **Os textos legais em inglês** (V24): termos, política, consentimentos (o geral e o das vagas) e os avisos que aparecem junto. **Escreva a proposta nas notas e espere o sim do Daniel**, de preferência depois de um advogado, inclusive sobre qual língua vale. Arquivo novo para cada língua; os textos em português já aceitos não mudam. Confira se é preciso avisar antes quem já tem conta, como a política promete. O texto em inglês da rodada fica para o passo 31.
3. **A limpeza** (V18): CSS, fontes, componentes, imagens e landing antigos que ninguém mais usa, com uma busca que prove isso. `DESIGN.md` e `PRODUCT.md` reescritos. Conferir também o README, o `CONTEXT.md` e o `docs/deploy.md`.
4. **A conferência final** (V21): o fluxo inteiro com o modelo falso, nas duas línguas e no `MODO=local`; todos os estados nas três larguras; e o Daniel no celular dele, num ambiente que não seja o de produção.
5. **O lançamento** (V19): atualizar a `spine/17` com a `main` e repetir a conferência. Abrir o PR final **e esperar o sim do Daniel para o merge, porque ele publica sozinho**. Depois do deploy, conferir as páginas públicas, o login e os redirecionamentos, e anotar como voltar atrás.

## Fora do escopo

As áreas novas. Chamadas pagas ao modelo.

## Pronto quando

- [x] Nenhuma tela usa o visual antigo, e a busca pelos tokens e componentes antigos não encontra uso.
- [ ] Os textos legais em inglês têm o sim do Daniel, e cada aceite guarda a versão na língua mostrada (teste).
- [ ] O fluxo inteiro passa nas duas línguas e no `MODO=local`, sem chamada paga.
- [ ] O Daniel testou no celular e aprovou o merge.
- [ ] `npm run typecheck`, `npm test` e `npm run build` passam, e o site no ar foi conferido.

## Notas de implementação

**Em andamento.** A #33 fez as telas que faltavam, e a #36, a limpeza e os documentos. Faltam os textos legais em inglês (#35), a conferência do app inteiro (#37), o teste do Daniel no celular e a decisão do lançamento (#38).

**Sobre o item marcado:** o painel continua com o visual próprio, de propósito (V16). Ele é a única tela que usa as classes e os tokens do `globals.css`, e `src/app/globals.css.test.ts` confere isso. As regras em elementos sem classe ainda alcançam todas as páginas. O PR da #36 mostra a busca e a comparação.

**As outras telas (PR #57, #33):**
- `MolduraPublica` não lê nada da pessoa e recebe a língua por prop. Por isso, também serve ao `error.tsx`, que roda no navegador.
- Os termos e a política só aparecem em inglês com a trava ligada **e** com o arquivo `src/conteudo/<nome>-en.md`, que hoje não existe. Sem os dois, ficam em português.
- O `global-error.tsx` traz o próprio estilo, fica sempre em português e só importa o React e o envio do relato do erro. Se `--bg` mudar, mude também a cópia dele.
- Como `error.tsx` e `not-found.tsx` ficam na raiz, o CSS de `_visual` carrega em todas as páginas.
- Na Configuração, o servidor devolve códigos e confere de novo ao salvar. O formulário mantém o que foi enviado.
- O painel tem a própria tela de erro e `lang="pt-BR"`. O 404 dele é o do app, para não revelar o que existe.

**As propostas dos textos legais (PR #44, #34):** ficam em `docs/propostas/textos-legais-en/`, e o app não as usa. Um teste confere isso, compara os blocos, números, nomes e contatos e garante que o português não mudou. Ele não sabe se a tradução é fiel. O `README.md` da pasta diz o que fazer na aprovação.

**A limpeza (#36):**
- **Saíram:** a capa, a barra de assinar e a gravura da landing antiga; a moldura antiga, com a faixa e os ornamentos; as versões antigas de "Apagar meus dados" e dos links do rodapé; a fonte Libre Caslon Display; e as regras e os tokens que ninguém mais usava no `globals.css`.
- **Ficou no `globals.css`** só o que o painel usa: as classes, os tokens, a Azeret Mono e as regras em elementos sem classe. Por causa dessas regras, também ficaram o bloco de isolamento do `landing.css`, o começo do `moldura.css` e os estados dos botões em `componentes.css`.
- **Uma classe repetida por acaso:** a regra antiga `.casa` também dava 16 px de margem às histórias escolhidas no modal do pitch, na landing (`.an-hist.casa`). A margem foi para o `landing.css`, e nada mudou na tela. Antes de apagar uma classe, procure também nos nomes montados no código.
- **Nada mudou na tela.** A barra do navegador também não: ela já era branca na tela de erro, que usa o `viewport` da página que falhou, e continua azul no painel. O `not-found.tsx` mantém um `viewport` próprio, porque o Next o lê depois dos layouts. Em inglês, o `<body>` agora segue a língua da página.
- **Peças iguais viraram uma só:** `c-rosto`, `c-centro`, `c-barra` e `c-oculto`.
- **Os arquivos auxiliares de design saíram** (`.impeccable/design.json` e o contrato da tela do link antigo), porque só descreviam o visual antigo. O `DESIGN.md` é a referência.
- As capturas do README são novas e só mostram dados inventados.

### A conferir

- **Textos:** os que estão fora do protótipo, no PR #57, e todos os textos legais em inglês (#35).
- **"O que você já tinha enviado está guardado"** aparecia em qualquer erro, até com o banco fora do ar e em páginas públicas. O app não conferia isso. **Decidido em 30/11/2026 (#64): a frase saiu** das duas telas de erro, e ficou só o que fazer. Falta conferir o inglês, que só a tela de erro comum tem.
- **`/apagado` agradece "por ter testado"** também a quem assinou. Já era assim.
- **Em inglês, "Terms of use" e "Privacy policy"** levam a textos em português, sem avisar.
- **Guardar as fontes novas no repositório,** em vez de baixá-las a cada build: veja os Achados.
- **Os 16 px do modal do pitch** parecem um acidente, e tirá-los mudaria a landing. **Decidido em 30/11/2026 (#64): ficam como estão.**

## Achados

- **O build pode falhar ao baixar as fontes do Google.** Nos PRs que contaram, falhou em 1 de 2 tentativas (#54, e só a primeira, no meio do trabalho), em 2 de 5 (#59) e em 2 de 4 (#61). Nessas vezes, tentar de novo sem mudar o código funcionou. Na #60, o build final passou na primeira tentativa, e na #36 nenhum falhou (o PR tem a contagem). As fontes novas também vêm do Google, então tirar a Libre Caslon Display não resolve. **Isso também pode derrubar o build da imagem de produção.** Guardar as fontes no repositório evitaria o problema, mas a decisão é do Daniel. A #37 deve conferir o build da imagem.
- **A Azeret Mono é só do painel, mas carrega em todas as páginas:** a variável dela precisa estar no `<html>`, onde o `:root` a lê.
- **Repetições que ficaram:** `.clio-form` e `.clio-vaga-form`; o `summary` com "+" e "−" de `.clio-curriculo-topo` e `.clio-vaga-cobertos`; a lista de versões, em `resultado.tsx` e `curriculo-da-vaga.tsx`; o `small` de `c-opcao`, em `aceite.css` e `curriculo.css`; as listas de `documento.css` e `ajustes.css`; o cartão com o rosto da Clio, em `parada.tsx`, `resultado.tsx` e `escrevendo.tsx`; e os links legais, também na Conta. São parecidas, mas não iguais, e juntá-las poderia mudar a aparência. As regras que devolvem o menu no fim da conversa continuam no `conversa.css`.
- **O nome `_documento.tsx`** não diz mais o que o arquivo tem: o link do código e os links do rodapé.
- **O `.env.example`** ainda diz que o WhatsApp é para os convites da landing.
- **O app não tem um `favicon.ico`,** e o pedido dele dá 404.
