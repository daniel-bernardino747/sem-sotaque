---
name: Clio
description: Fundo claro, cartões brancos e uma ação verde por vez. A origem de cada número aparece na linha e no sinal, não só na cor. Um sistema só para a landing e o app.
colors:
  bg: "#e8ebee"
  surface: "#ffffff"
  surface-2: "#f5f6f8"
  ink: "#13161b"
  ink-2: "#2a2f37"
  muted: "#545c67"
  line: "#dce0e5"
  line-strong: "#c3c9d0"
  control: "#747d88"
  accent: "#0a6a5a"
  accent-hover: "#08594b"
  accent-soft: "#e1f1ec"
  accent-line: "#a7d4c6"
  hit: "#ffe97d"
  hit-line: "#8a6100"
  reject: "#a3302a"
  reject-soft: "#fae9e6"
typography:
  titulo:
    fontFamily: "Schibsted Grotesk, Instrument Sans, Segoe UI, system-ui, sans-serif"
    fontSize: "28px"
    fontWeight: 800
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  titulo-largo:
    fontFamily: "Schibsted Grotesk, Instrument Sans, Segoe UI, system-ui, sans-serif"
    fontSize: "36px"
    fontWeight: 800
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  secao:
    fontFamily: "Schibsted Grotesk, Instrument Sans, Segoe UI, system-ui, sans-serif"
    fontSize: "19px"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  pergunta:
    fontFamily: "Schibsted Grotesk, Instrument Sans, Segoe UI, system-ui, sans-serif"
    fontSize: "21px"
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: "-0.01em"
  corpo:
    fontFamily: "Instrument Sans, Segoe UI, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.5
  botao:
    fontFamily: "Instrument Sans, Segoe UI, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1.2
  pequeno:
    fontFamily: "Instrument Sans, Segoe UI, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  foco: "6px"
  controle: "8px"
  r: "12px"
  pilula: "99px"
spacing:
  botoes: "10px"
  cartao: "12px"
  tela: "16px"
  cartao-dentro: "18px"
  tela-larga: "20px"
components:
  botao:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.botao}"
    rounded: "{rounded.controle}"
    padding: "10px 18px"
    height: "46px"
  botao-primario:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.surface}"
    typography: "{typography.botao}"
    rounded: "{rounded.controle}"
    padding: "10px 18px"
    height: "46px"
  botao-primario-hover:
    backgroundColor: "{colors.accent-hover}"
    textColor: "{colors.surface}"
  botao-perigo:
    backgroundColor: "{colors.reject}"
    textColor: "{colors.surface}"
    typography: "{typography.botao}"
    rounded: "{rounded.controle}"
    padding: "10px 18px"
    height: "46px"
  campo:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.controle}"
    padding: "10px 12px"
    height: "46px"
  cartao:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.r}"
    padding: "18px"
  aviso:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.r}"
    padding: "16px"
  aviso-alerta:
    backgroundColor: "{colors.reject-soft}"
    textColor: "{colors.ink}"
    rounded: "{rounded.r}"
    padding: "16px"
  etiqueta:
    backgroundColor: "{colors.accent-soft}"
    textColor: "{colors.accent}"
    padding: "4px 8px"
  etiqueta-falta:
    backgroundColor: "{colors.reject-soft}"
    textColor: "{colors.reject}"
    padding: "4px 8px"
  estimado:
    backgroundColor: "{colors.hit}"
    textColor: "{colors.ink}"
    padding: "0 3px"
---

# Design System: Clio

## Overview

Este documento descreve o que está no código. As decisões são as V1–V26, em `docs/decisoes.md`, e cada tela nasceu do protótipo aprovado (passo 34).

**Um sistema só, para a landing e o app** (V18). Cinza claro no fundo, cartões brancos, texto quase preto e uma ação verde em destaque. É CSS puro, sem biblioteca de componentes, e não há tema escuro (V12).

**O que o sistema protege:**

- **A próxima coisa a fazer.** Cada tela diz onde a pessoa está e o que vem agora.
- **A origem de cada número** (V13). Ela aparece na linha e no sinal, e por isso continua visível sem a cor.
- **A conversa.** Uma pergunta por vez, em destaque, sem balões (V9). Ela precisa funcionar num celular com o teclado aberto.
- **Os momentos sérios.** A personagem não aparece quando a pessoa decide sobre dados ou dinheiro (V14).

**Onde fica:**

| Arquivo | O que tem |
|---|---|
| `src/app/_visual/tokens.css` | Cores, fontes e canto, na classe `clio-base` |
| `src/app/_visual/fontes.ts` | As três fontes do app e da landing, pelo `next/font/local` |
| `src/fontes/` | Os arquivos das quatro fontes (a quarta, Azeret Mono, é do painel), cada uma com a licença e a origem, e as reservas |
| `src/app/_visual/componentes.css` | As peças comuns, com o prefixo `c-` |
| `src/app/_visual/moldura.css` | O topo, o menu, a tela e o rodapé do app |
| `src/app/casa/_telas/*.css`, `_publica/*.css` e `entrar/entrar.css` | O que é só de uma tela, com o prefixo `clio-` |
| `src/app/_landing/landing.css` | A landing, toda sob `.landing` |
| `src/app/globals.css` e `src/app/admin/painel.css` | O painel (veja "O painel") |

## Colors

Os tokens ficam na classe `clio-base`, e não no `:root`, então o painel nunca os vê.

- **Fundos:** `--bg` é a página. `--surface` é o cartão, o campo e o botão. `--surface-2` é o hover e a etiqueta neutra.
- **Texto:** `--ink` é o principal, e `--muted`, o secundário. `--ink-2` fica entre os dois e hoje só é usado na landing.
- **Linhas:** `--line` e `--line-strong` só separam partes. Campos e botões usam `--control`, que chega a 3:1 em cima dos três fundos.
- **Verde (`--accent`, `--accent-hover`, `--accent-soft`, `--accent-line`):** só para ação e progresso. No app, são botões, links, a área atual, a barra da Cobertura e as etiquetas de progresso. A landing ainda usa verde e amarelo em mais alguns lugares. Essa decisão do Daniel está nos Achados do passo 35.
- **Amarelo (`--hit`, `--hit-line`):** no app, um número estimado.
- **Vermelho (`--reject`, `--reject-soft`):** erro, "Não coberto" e o que não dá para desfazer.

**Fora dos tokens:** o fundo do rosto da Clio e o fundo das respostas na conversa; as sete cores das linhas do Zoom (`zoom.css`), com o contraste conferido por teste; e, só na landing, o violeta da Clio e as cores da ferramenta "por vaga".

**Duas cópias do `--bg`:** o `html` e o `body` ficam fora de `clio-base`, por isso `moldura.css` e `landing.css` repetem `#e8ebee`. O `global-error.tsx` repete as próprias cores de propósito: ele precisa funcionar mesmo se o CSS falhar.

### Contraste

`src/app/_visual/tokens.test.ts` calcula o contraste a partir do próprio CSS, nos pares que ele lista: 4,5:1 para texto e 3:1 para a borda de campos e botões. Não mede estados desativados nem o fundo das respostas na conversa.

## Typography

| Fonte | Token | Uso |
|---|---|---|
| Instrument Sans | `--font-ui` | Leitura, botões e campos |
| Schibsted Grotesk | `--font-display` | Títulos, a marca "Clio" e a pergunta atual |
| JetBrains Mono | `--font-mono` | O botão PT/EN e detalhes da landing |

- **Tamanhos no app:** o `h1` tem 28 px (36 px a partir de 900 px de largura), o `h2`, 19 px, e o `h3`, 16 px. O texto tem 16 px, e `c-pequeno`, 14 px. A pergunta atual tem 21 px.
- **Nomes reais:** as variáveis do `next/font` (`--l-instrument`, `--l-schibsted` e `--l-jetbrains`) só existem em quem usa a classe `FONTES`.
- **Cada fonte tem dois arquivos,** `latin` e `latin-ext`, em duas chamadas do `next/font/local`, para cada um ter o seu `unicode-range`. As duas formam uma família só, com o nome da constante da chamada `latin`. Nenhuma outra fonte pode usar esse nome, nem no `layout.tsx`. Se um dos dois nomes mudar sozinho, o texto perde uma das faixas, sem erro no build. `src/fontes/fontes.test.ts` confere isso no código, mas não vê o CSS do build.
- **Isso foi conferido no build com Turbopack,** que o `npm run build` usa. Pelo código do Next, o `next build --webpack` pode tirar o `latin-ext` sem avisar, porque ninguém usa as constantes dele. Antes de trocar, procure as duas faixas no CSS do build.
- **As reservas** (`src/fontes/reservas.css`) são o Arial com o tamanho de cada fonte. Valem enquanto a fonte carrega e, depois disso, para os caracteres que ela não tem, como o `→` da landing. Os números são os que o Next usa para as mesmas fontes no Google. O cálculo a partir dos arquivos dá outros e muda o texto.
- **Para trocar ou atualizar uma fonte,** troque os dois arquivos, o `OFL.txt` e o `ORIGEM.md` e confira a licença, as duas faixas (`unicode-range`), a reserva e as telas.

## Layout

**Primeiro o celular** (V8). As telas foram feitas para 360, 390 e 1300 px, e o computador começa em 900 px.

- **Topo:** preso no alto, com a marca "Clio" e, para quem entrou, o link da Conta.
- **Menu:** Início, Conversa, Vagas e Currículo. Fica preso embaixo no celular e à esquerda (208 px) no computador. Não aparece antes do consentimento nem sem Assinatura. No celular, some também na conversa com uma pergunta aberta e dá lugar a um "Voltar" no topo.
- **Tela:** uma coluna de até 720 px. O mapa do Currículo é mais largo. A entrada e o link antigo têm 480 px.
- **Rodapé:** em toda tela de quem entrou, depois do conteúdo, com "Apagar meus dados" (#47). Sem o menu, tem também "Sair", menos na área Conta e no `MODO=local`.
- **As molduras:** `Moldura` (`casa/_telas/moldura.tsx`) é a de quem entrou. Ela decide o que aparece, **mas não dá permissão**: cada página confere o acesso no servidor. `MolduraPublica` (`_publica/moldura.tsx`) não lê nada da pessoa, então serve também à tela de erro.

**Conversa com pouca altura** (`espaco-da-tela.ts`): a pergunta e o campo viram um bloco só, acima do teclado. A barra da Cobertura some, e a porcentagem continua. No Android, a página encolhe (`interactiveWidget: 'resizes-content'`, no `layout.tsx` da raiz). No iOS, a altura vem do `visualViewport`.

**Ligações que quebram em silêncio:**

- **Os 57 px do topo** aparecem no `moldura.css` e no `conversa.css`. Se a altura do topo mudar, mude todos.
- **`.clio-pe [role='alertdialog']`** é como o `chat.tsx` e o `moldura.css` sabem que a confirmação do rodapé está aberta. Com ela aberta, o rosto da Clio se esconde e a página não empurra os botões.
- **`img[src^='/clio/']`** é como o `moldura.css` acha o rosto. Trocar a pasta ou usar `next/image` quebra essa regra.

## Elevation & Depth

Quase tudo é plano. O que separa as partes é a cor do fundo e uma linha de 1 px. No app, `box-shadow` só desenha linhas: a barra da área atual, por dentro do link, e o contorno verde da opção escolhida na Configuração e do campo da conversa. Só a landing tem sombras, no que imita janelas e e-mails.

## Shapes

- **12 px (`--r`):** cartões e avisos.
- **8 px:** botões, campos, opções e itens do menu.
- **6 px:** etiquetas e o contorno do foco.
- **Pílula (99 px):** o botão PT/EN e a barra da Cobertura. O rosto da Clio é um círculo.

## Components

### Peças comuns (`componentes.css`)

| Para | Classes |
|---|---|
| Botão (`<button>` ou `<a>`) | `c-botao`, com `c-primario` ou `c-perigo` |
| Ação com cara de link, num alvo de 44 px | `c-link`, com `c-neutro` ou `c-risco` |
| Grupo de botões | `c-botoes`; com `c-empilha`, cada um ocupa a largura toda no celular |
| Campo (o `<label>` em volta dele) | `c-campo`; no erro, `aria-invalid="true"` no campo |
| Checkbox ou radio, com o texto | `c-opcao` |
| Cartão | `c-cartao`; com `c-centro`, para um estado vazio ou uma espera |
| Texto à esquerda e algo à direita | `c-linha` |
| Etiqueta | `c-etiqueta`, com `c-neutra` ou `c-falta` |
| Aviso | `c-aviso`; com `c-alerta`, para erro ou o que não dá para desfazer |
| Texto de um erro | `c-erro` |
| Cobertura | `c-barra`, com um `<span>` da largura da porcentagem, que também aparece escrita |
| Rosto da Clio | `c-rosto` (44 px); com `c-grande`, 88 px |
| Língua | `c-lingua` e `c-lingua-opcao` (`EscolhaDeLingua`) |
| Texto | `c-suave`, `c-pequeno`, e `c-oculto` para o que só o leitor de tela recebe |

### A origem de um número (V13)

- **`c-afirmado`:** texto escuro, em negrito, com sublinhado cheio.
- **`c-estimado`:** fundo amarelo, com linha tracejada. O `~` faz parte do texto.
- **Sem número:** um resultado sem número não leva nenhuma das duas. No Zoom, o ponto dele é vazado.
- Não use essas classes num `<mark>`: o navegador pintaria um número afirmado de amarelo.
- As duas podem quebrar no meio de um valor como "1–2". A landing impede isso com `white-space: nowrap`. Isso não vai para a peça comum, porque um resultado longo precisa poder quebrar.

### A conversa

A pergunta atual fica em destaque, com o rosto da Clio. As anteriores ficam compactas, e as respostas, num fundo suave. Só a pergunta pronta é anunciada ao leitor de tela, inteira e uma vez. Os botões que esperam usam `aria-disabled`, e não `disabled`, para não perder o foco.

### O Zoom

É o mapa da área Currículo: carreira, experiência e história, com links comuns, sem JavaScript. A cor e o número de uma história seguem a ordem em que ela foi criada. Uma linha mostra até 4 pontos no celular e 8 no computador; o resto vira "+N". Um número nunca é cortado. O leitor de tela recebe o texto inteiro.

### Uma vaga

São duas abas, "Currículo" e "O que a vaga pede", com setas, Home e End. O PDF aparece na página só a partir de 900 px e sem toque. Nas outras telas, ficam os botões.

### Confirmações

Aparecem na própria página, em dois passos, sem janela do navegador. O foco vai para "Cancelar" ao abrir e volta para o botão que abriu ao cancelar.

### A Clio (V14, V15)

Aparece parada, sem som. **Nunca** aparece no consentimento, nos pagamentos, nos erros ou ao apagar dados. Ela pergunta e escreve; o Daniel responde pelo produto, pelos dados e pelo suporte. Só a landing anima, tem som e repete o rosto em outros lugares.

### Movimento

No app, só duas coisas se mexem: a cor dos botões, em 0,15 s (a transição vem do `globals.css`), e a espera da conversa. A conversa tem a sua própria animação de espera, e ela para com `prefers-reduced-motion`. Na landing, nada anima com movimento reduzido, e o botão de som não aparece.

### O painel

O `/admin` tem **visual próprio, escuro, de propósito** (V16): `globals.css` e `painel.css`, com a Azeret Mono nos rótulos e nos números. Ele também usa verde, violeta e amarelo com outros sentidos. **Não copie nada dele para o app.**

- **As classes do `globals.css` são só do painel.** `src/app/globals.css.test.ts` falha se sobrar uma classe que ele não escreve, se outra tela escrever uma delas, ou se sobrar uma variável ou animação que ninguém usa.
- **As regras do `globals.css` em elementos sem classe** (`button`, `h1`, `p`, `a`, `main`…) **alcançam todas as páginas.** O app e a landing desfazem o que precisam: é o começo de `moldura.css`, os estados dos botões em `componentes.css` e o bloco "isolamento" de `landing.css`. Esses blocos só podem sair quando essas regras saírem.
- A cor da barra do navegador do painel está em `admin/layout.tsx`. A das outras páginas, no `layout.tsx` da raiz e no `not-found.tsx`.

### O PDF

É o documento, não a interface. Vem de um template fixo, que este sistema não muda (V16).

## Do's and Don'ts

### Do:

- **Do** usar os tokens e as peças `c-*` antes de criar uma classe.
- **Do** dar uma classe a todo botão do app: sem ela, ele pega o visual do painel. A landing já desfaz esse visual em todos os botões dela.
- **Do** pôr toda regra de tela debaixo de `.clio-app`, e cada classe `clio-*` num arquivo só (`estilos.test.ts`).
- **Do** escrever os textos em PT e EN, lado a lado, em `_textos/`. Um teste acusa o que falta. A landing guarda os dela em `_landing/textos.tsx`.
- **Do** marcar com `lang` o que está em outra língua: `pt-BR` no que a pessoa contou e na entrevista, e `en` nos bullets. Cada moldura diz a própria língua, e o `<body>` não diz nenhuma.
- **Do** manter alvos de 44 px ou mais e o foco visível.
- **Do** conferir a 360, 390 e 1300 px, com teclado e movimento reduzido, sem rolagem horizontal.

### Don't:

- **Don't** usar verde para dizer que um número foi afirmado. No app, verde é ação ou progresso.
- **Don't** deixar um sentido só na cor. Use também uma linha, um sinal ou palavras.
- **Don't** usar `--line` ou `--line-strong` na borda de um campo ou botão. Use `--control`.
- **Don't** mostrar a Clio num momento sério, nem pôr balões na conversa.
- **Don't** pôr no menu uma área que não existe (V4).
- **Don't** gravar nada nem chamar o modelo quando alguém só abre uma área (V6). A exceção é retomar uma geração que o servidor perdeu, como já era antes.
- **Don't** mudar o texto de um consentimento já aceito.
- **Don't** usar uma peça do painel no app, nem uma do app no painel.
