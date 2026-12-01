# 37: Da entrada à conversa

## Objetivo

O caminho até a primeira pergunta e a tela da conversa, a mais usada do app.

## Ler antes

- `docs/decisoes.md`: "O redesenho do app" (V1–V26)
- `docs/steps/34-prototipo-do-app.md`, com o protótipo aprovado e as notas
- `src/app/entrar/`, `src/app/s/[token]/page.tsx` e as telas de consentimento, importação, cabeçalho e assinatura em `src/app/casa/_telas/`
- `src/app/casa/_telas/chat.tsx`, `conversa.tsx` e `src/app/casa/_chat.ts`
- `src/app/casa/conversa/page.tsx`, `src/app/casa/vagas/[id]/conversa/page.tsx` e, em `src/app/casa/acoes.ts`, `continuarConversa` e `contarAlgo`
- A seção "o chat do interrogatório" do `globals.css`: o teclado, a âncora e o que fica preso na tela

## Fazer

1. **A entrada,** com a troca de língua; o link antigo; o consentimento e as telas sem Assinatura, sem menu e sem a Clio (V7, V14, V15). **O texto em português dos consentimentos já aceitos não muda.**
2. **A importação,** com o rascunho do que foi lido e os estados de erro. Em inglês, o aviso de que a entrevista é em português aparece antes da primeira pergunta (V23).
3. **A conversa** (V8, V9), geral e da vaga: a pergunta em destaque, o histórico, o campo de resposta com o teclado aberto, a Cobertura, "Pular esta", "Terminei?" e os assuntos pendentes. O protocolo das mensagens não muda.
4. **A Conversa sem pergunta aberta** (V6): a situação e os botões. Teste primeiro que abrir `/casa/conversa` não chama o modelo nem muda a fila, e que só os botões reabrem a conversa. **Atenção:** hoje a tela também continua sozinha um turno interrompido (`continuarAoAbrir`). Uma pergunta já em andamento pode continuar assim; uma conversa encerrada, não.

## Fora do escopo

Prompts, avaliador, regras de resposta e limites. Entrevista em inglês. O modo rodada (31).

## Pronto quando

- [ ] Uma pessoa inventada vai da entrada à oferta de parar com o modelo falso (teste ou roteiro no navegador, sem chamada paga).
- [x] Abrir a Conversa já encerrada não chama o modelo nem muda a fila; só os botões reabrem (teste).
- [ ] Com o teclado aberto no celular, a pergunta e o campo continuam visíveis, e o menu não aparece.
- [x] Em inglês, o aviso da entrevista em português aparece antes da primeira pergunta (teste). Perguntas e respostas não são traduzidas.
- [ ] Cada tela e cada estado deste passo conferidos a 360, 390 e 1300 px, em português e em inglês, com teclado e movimento reduzido, sem rolagem horizontal.
- [ ] Os textos novos têm o sim do Daniel nas duas línguas.
- [x] `npm run typecheck`, `npm test` e `npm run build` passam, e o PR vai para a `spine/17`.

## Notas de implementação

Os PRs dizem o que foi conferido em cada tela, com os números e os limites. Aqui ficam só as notas que servem a quem mexer no código depois.

**Em andamento.** Falta a aprovação dos textos e a conferência completa, que fica para a #37 e a #38. Cada PR lista o que ficou de fora: em geral, celular de verdade, leitor de tela e parte dos estados.

**O que ficou sem marcar, e por quê:**
- **Da entrada à oferta de parar:** o roteiro do PR #49 começa na primeira pergunta. O caminho desde a entrada é da #37.
- **O teclado aberto:** só foi simulado, com telas baixas e um `visualViewport` falso. Falta um celular de verdade (#38).

**Onde está cada prova:** a conversa encerrada em `casa/_telas/parada.test.ts`; o aviso em inglês em `casa/_telas/importar.test.ts`. O build passou nos PRs, mas alguns falharam antes ao baixar as fontes do Google: veja os Achados do passo 39.

**A conversa (PR #49, #28):**
- O que um turno faz com a tela fica em `turno-na-tela.ts`, e os testes usam o `turnoEmFluxo` de verdade com o modelo falso. O protocolo (`_chat.ts`) não mudou.
- A tela corrige perdas que já existiam: depois de um 409, uma resposta que não chegou ou uma conexão cortada, ela se compara com o banco. Uma resposta que não foi salva volta para o campo.
- **Depois de um turno sem pergunta (`reler === 'nada'`), a tela nunca continua sozinha.** Isso poderia repetir chamadas pagas.
- `espaco-da-tela.ts` considera pouca altura até 520 px visíveis, ou com pelo menos 120 px cobertos. O zoom com dois dedos não conta.
- Só a pergunta pronta entra na região que o leitor de tela anuncia. O Chrome avisa que o foco saiu antes de tirar o elemento da página. Isso só aparece no navegador, não nos testes.

**A conversa parada (PR #58, #29):**
- `src/interrogatorio/fim.ts` decide se a conversa acabou: compara a hora do evento `terminou` com as mensagens e as reaberturas que vieram depois.
- O botão da tela parada envia quantas mensagens a tela mostrava (`vista`), e só aquele mesmo fim é reaberto. As rotas do chat recusam um turno numa conversa encerrada, com o 409 que a tela já entende.
- O que conta como aberto (`coisasAbertas`) segue a regra do Início.
- O fim pelo teto numa retomada ou numa vaga é reconhecido pelo texto da despedida (`DESPEDIDA_DO_TETO_NA_RETOMADA`). Se o texto mudar, o antigo precisa continuar sendo reconhecido.
- Para montar dados de teste, use `encerrarInterrogatorio`. Só mudar o `estado` não grava o evento.

**A resposta enviada de uma aba antiga (#66):**
- Quando a conversa termina em outra aba e a página troca a tela, o que não foi salvo aparece na tela da conversa parada ou na página da vaga, com "Copiar" e "Descartar": as respostas em dúvida e o que estava no campo. Se um botão reabrir a conversa, o aviso continua acima do campo.
- O texto fica só na memória do React, no layout de `/casa` (`casa/layout.tsx`, `memoria-dos-guardados.tsx`). Sair ou apagar os dados leva para fora de `/casa`, e a memória some. Ela também é limpa no `pagehide`, porque o navegador pode guardar a página para o "Voltar" dele.
- A chave é a sessão mais a vaga (ou a geral), e o `Chat` também usa essa chave. Assim, o texto de uma conversa ou de uma conta nunca aparece em outra.
- **Uma resposta recusada com 409 e um rascunho com certeza não foram salvos** e sempre aparecem. Eles só saem do aviso se a pessoa enviar as mesmas palavras depois de vê-los. Uma resposta em dúvida (sem confirmação do servidor) é comparada com o banco por quantas vezes as palavras dela aparecem. Se outra aba salvou as mesmas palavras, essa resposta pode não aparecer.
- `casa/error.tsx` é o erro da raiz dentro do layout de `/casa`: com o erro da raiz, a memória sumiria antes de "Abrir de novo".
- A comparação com o banco é feita no navegador (`nao-enviados.ts`). Por isso, as duas telas mandam para o navegador o que a pessoa já disse naquela conversa. O texto não salvo não vai para o servidor.
- O campo do aviso tem `autoComplete="off"` e não tem nome. Sem isso, o navegador pode guardar o valor dele com o histórico da aba.
- **Ainda se perde** ao fechar ou recarregar a aba, e também ao usar um link do menu ou "Voltar", que abre outra página. O mesmo vale se o Next recarregar a página inteira no lugar de só trocar a tela, como depois de um deploy ou quando a leitura falha. Se a pessoa perder o acesso ou precisar aceitar um texto novo, ela vai para o Início, que não mostra o aviso. Outra aba que já estava aberta não percebe se a pessoa sair ou apagar os dados nesta. Guardar por mais tempo pode pedir uma mudança na política de privacidade, e o Daniel ainda não decidiu isso.

**A entrada e as telas sem Assinatura (PR #59, #26):**
- `MolduraPublica` tem `topo` (para o PT/EN) e `estreita` (480 px).
- O link antigo não tem PT/EN nem links no rodapé e segue a língua já escolhida. `s/[token]/pagina.test.ts` cobre essa tela.
- O inglês da assinatura não vem da proposta da #34. A #35 precisa escolher entre os dois.

**O consentimento e a importação (PR #61, #27):**
- Cada envio leva a versão mostrada, com um selo da Sessão. Se o selo não valer, nada é gravado, e o texto volta com um aviso. A chave fica na memória do processo: com mais de uma instância do app, ela precisa ser comum.
- A ação ignora qualquer versão ou língua que venha do formulário. Nos testes, use `textoParaMostrar` para ter um selo.
- Um arquivo de consentimento novo muda o que a tela mostra, mas ele também precisa entrar nas regras de permissão do PR #41.
- O texto aparece inteiro, na ordem do arquivo. O título, as caixas e os botões em volta seguem a língua dele.
- `ErroImport` só tem o código, e a frase fica em `_textos/importar.ts`. Um erro não apaga o que a pessoa digitou, e um arquivo recusado sai do campo. Com uma página de antes de um deploy, a tela pede para copiar o texto e recarregar.

**"Apagar meus dados" no rodapé (PR #60, #47; registrado na V3):**
- A moldura põe o botão no fim de toda tela de quem entrou. Nenhuma tela precisa de um botão próprio.
- O `chat.tsx` procura `.clio-pe [role='alertdialog']` e não rola sozinho se a confirmação está à vista e o foco, fora da conversa. O `moldura.css` usa o mesmo seletor para esconder o rosto da Clio e segurar a posição da página.

**A limpeza (#36):** a conversa usa `c-barra`, `c-rosto` e `c-oculto`. O `conversa.css` continua escondendo a barra quando há pouca altura.

### A conferir

- **O aviso do texto que não foi salvo (#66):** todos os textos, em português e em inglês. Eles estão em `naoEnviados`, em `casa/_textos/conversa.ts`, e no PR da #66.
- **Textos:** os que estão fora do protótipo, nos PRs #49, #58, #59 e #61. Todo o inglês em volta do consentimento e da assinatura é da #35.
- **O que saiu da abertura do consentimento:** "De 20 a 40 min", "Pode parar e voltar quando quiser" e "Nenhum número inventado". A abertura também não dizia mais que a conversa é em português e que o currículo sai em inglês, em PDF. **Decidido em 30/11/2026 (#64): voltaram**, entre a abertura e o texto legal, fora do cartão dele e na mesma língua que ele. Ainda falta conferir a frase sobre as línguas, que foi reescrita, e o inglês, que é aprovado com a #35.
- **O aviso da entrevista em português** fica no fim do rascunho, e não numa tela só dele, como no protótipo.
- **Com o inglês ligado e sem os termos em inglês,** a tela de assinar pediria, em inglês, o aceite de um texto que só existe em português.
- **Na Conta, os dois "Apagar meus dados"** ficam perto um do outro. Vale olhar no celular.

## Achados

- **Uma resposta com mais de 4.000 caracteres é recusada,** e a tela só mostra o erro genérico. Já era assim. Falar do limite pede um texto novo.
- **Depois de um 409, a página pergunta de novo cerca de uma vez por segundo,** enquanto o turno durar e faltar uma pergunta. Cada 409 grava `turno_ocupado`. A recarga de antes também repetia.
- **Conversas reabertas antes do PR #58,** sem nenhuma fala depois, aparecem encerradas. "Continuar" resolve. Uma resposta enviada de uma aba antiga, depois que a conversa termina, aparece para copiar, mas só enquanto a página continua aberta (#66).
- **Corrida rara:** a rota do chat confere o fim antes da trava. Se outro turno encerrar a conversa nesse intervalo, um pedido já conferido ainda pode rodar. Conferir de novo dentro da trava resolveria. Não há teste.
- **Só um bloco de empresa, uma formação ou uma anotação da fila em aberto** não mostra "Continuar", embora `retomar` possa abrir um deles. Mudar isso pede a mesma regra no Início.
- **"Contar algo novo" no Início** ainda pode trocar o assunto que outra aba acabou de reabrir.
- **O rodapé e a rolagem:** enquanto uma pergunta chega, a conversa ainda pode tirar a pessoa do rodapé antes de ela abrir a confirmação. Onde o navegador não aceita `overflow-anchor`, uma pergunta ainda pode empurrar a confirmação já aberta. No iOS, com o teclado aberto e a página no fim, uma pergunta longa pode sair por cima. Nada disso foi testado em celular.
- **Com a confirmação aberta, o rosto da Clio some da página toda,** mesmo se a pessoa voltar à pergunta. Ele volta quando ela cancela.
- **O Corpus sem menu** tem "Apagar meus dados", mas não "Sair", que fica na Conta, a um toque. Já era assim.
- **"Gerenciar assinatura" e os links legais** saíram do rodapé das telas sem Assinatura e estão na Conta. Na tela de assinar, os termos e a política continuam no texto.
- **Links dentro de frases** têm 44 px de altura, e o espaço entre as linhas fica irregular. Isso vem de `componentes.css`.
- **Erros mostrados no formulário** não chegam ao `error.tsx`. As falhas no servidor continuam registradas. Falta de internet e página de antes de um deploy, não.
- **O botão de escolher arquivo é do navegador** e segue a língua dele.
- **Os hooks `useEnvio` e `useArquivo`** só foram conferidos no navegador, porque o repo não tem um DOM de teste.
