# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Dev brasileiro que quer uma vaga internacional. Conta a própria carreira em português e precisa de um currículo em inglês. Pode usar o celular ou o computador, e a conversa leva de 20 a 40 minutos. Desconfia de "IA que escreve currículo" e vai entregar dados da própria carreira.

Há dois jeitos de usar:

- **Hospedado:** a pessoa entra com o GitHub ou o Google e assina. Um link antigo do v0 só serve para ligar o que ela já tinha à Conta nova.
- **`MODO=local`:** uma pessoa só, na própria máquina, sem login, pagamento ou consentimento. Ela escolhe na Configuração como o app chega ao modelo.

O Daniel é quem responde pelo produto. Ele acompanha as sessões no painel (`/admin`), que só existe no hospedado. O painel só mostra a conversa, o Corpus, os currículos e as vagas de quem liberou a leitura. Dos outros, mostra números e o que a pessoa mandou no fim da sessão (passo 22).

## Product Purpose

A Clio ajuda a pessoa a contar o que fez e transforma isso num currículo de uma página, em inglês, para vagas em geral e para cada vaga. Ela pergunta, e toda linha aponta para algo que a pessoa contou.

## Positioning

Não é "IA que escreve currículo". É uma entrevista que nunca inventa número: a pessoa afirma ou chega a uma estimativa por uma âncora, e depois consegue defender o número na entrevista de emprego. Quando não há número, o resultado fica sem número. Quando uma vaga pede algo que o currículo não mostra, a tela diz "Não coberto".

## Operating Context

- **O caminho:** entrada → Assinatura → consentimento → importação (PDF, texto ou um arquivo do Corpus) → rascunho → conversa → topo do currículo → espera → currículo em PDF → fim da sessão. No `MODO=local`, começa na importação.
- **O menu** tem Início, Conversa, Vagas e Currículo. A Conta fica no topo. Ele aparece depois da Assinatura e do consentimento. No celular, some enquanto há uma pergunta aberta.
- **Início** mostra o próximo passo, a Cobertura e as Vagas recentes.
- **Conversa** traz uma pergunta por vez. A pessoa pode pular, parar e voltar depois. Quando a conversa termina, a tela mostra a situação, e só os botões a reabrem.
- **Vagas** aparece desde o começo e diz o que falta para liberar. Cada vaga tem o currículo e o que ela pede, em duas abas.
- **Currículo** mostra o material num mapa (o Zoom), o PDF, as versões e o fim da sessão. O "antes e depois" fica na landing e no painel, mas não no app.
- **Abrir uma área do menu não reabre a conversa nem começa uma geração nova.** A área Currículo e a página de uma vaga só retomam uma geração que o servidor perdeu.
- **"Apagar meus dados"** fica na Conta e no rodapé das telas de quem entrou, em dois passos, inclusive antes do consentimento e sem Assinatura. "Baixar meu Corpus" também não depende da Assinatura.

## Capabilities and Constraints

- Next.js 16.4.6 e CSS puro. `DESIGN.md` descreve o sistema, que vale para a landing e o app. O painel tem visual próprio.
- **Duas línguas:** os textos da interface estão em português e em inglês, no código. **O inglês do app continua desligado,** até os textos legais em inglês serem aprovados (V24). A landing já existe nas duas línguas. A entrevista, o que a pessoa conta e os e-mails ficam em português. O currículo sai em inglês.
- **O aceite geral** guarda a versão do texto que a pessoa viu. Um texto de consentimento já aceito nunca muda.
- **O modelo nunca escreve LaTeX.** O PDF vem de um template fixo, e o redesenho não mudou esse template nem a geração.
- **Ainda não existem:** a leitura do ATS, o pitch, o treino, o andamento das candidaturas, o modo rodada, a Viagem e os pedidos no Currículo. Nenhum deles é uma área do menu.
- O vocabulário está em `CONTEXT.md`. A redação do currículo segue `docs/regras-de-redacao.md`. O Daniel aprova os textos novos da interface antes do lançamento.

## Brand Commitments

- **O produto se chama Clio.** Antes, sem-sotaque. O domínio, o repositório e o formato do arquivo do Corpus mantêm o nome antigo.
- **Quem fala** (V15): a Clio pergunta e escreve. O Daniel responde pelo produto, pelos dados e pelo suporte. Os textos que ainda misturam as duas vozes estão nas notas do passo 38, em "A conferir".
- **A Clio é uma personagem,** parada e sem som no app. Ela nunca aparece no consentimento, nos pagamentos, nos erros ou ao apagar dados.
- **Proibido:** gradiente roxo, vidro fosco (glassmorphism), emoji e visual genérico de SaaS de IA.

## Evidence on Hand

- **O exemplo da landing e do README** usa o Rodrigo, uma pessoa inventada. Nem todos os números dele na landing batem com a persona dos testes: veja os Achados do passo 35.
- **Textos legais:** `src/conteudo/`, em português. As propostas em inglês estão em `docs/propostas/textos-legais-en/`, e o app não as usa.
- **O que já foi conferido no redesenho, e o que falta,** está nas notas dos passos 35 a 39.
- **Não há depoimentos, clientes ou resultados reais para mostrar,** e nada disso pode ser inventado. Dados de pessoas reais nunca entram em material visual.

## Product Principles

1. **Todo número tem origem,** e ela aparece sem depender da cor.
2. **Uma coisa por vez:** a próxima ação no Início, a pergunta atual na conversa.
3. **Abrir não é mudar:** só um botão reabre a conversa ou começa algo novo.
4. **Seriedade antes de encanto:** a personagem sai quando a pessoa decide sobre dados ou dinheiro.
5. **O material vale mais que o documento:** o Zoom mostra de onde vem cada linha e o que já foi contado.
6. **A pessoa é dona do que conta:** baixar o Corpus e apagar tudo não dependem de pagar.

## Accessibility & Inclusion

- **A meta:** contraste AA, 3:1 na borda dos controles, alvos de 44 px ou mais, uso só com o teclado, foco visível e movimento reduzido. O layout começa em 360 px, sem rolagem horizontal.
- **O que foi conferido:** medidas num Chrome sem janela e testes automáticos. As notas de cada passo dizem quais telas e estados entraram.
- **O que ainda falta:** celular de verdade, teclado virtual, leitor de tela, zoom, Safari e Firefox.
