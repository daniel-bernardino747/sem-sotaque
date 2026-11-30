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
- [ ] Abrir a Conversa já encerrada não chama o modelo nem muda a fila; só os botões reabrem (teste).
- [ ] Com o teclado aberto no celular, a pergunta e o campo continuam visíveis, e o menu não aparece.
- [ ] Em inglês, o aviso da entrevista em português aparece antes da primeira pergunta (teste). Perguntas e respostas não são traduzidas.
- [ ] Cada tela e cada estado deste passo conferidos a 360, 390 e 1300 px, em português e em inglês, com teclado e movimento reduzido, sem rolagem horizontal.
- [ ] Os textos novos têm o sim do Daniel nas duas línguas.
- [ ] `npm run typecheck`, `npm test` e `npm run build` passam, e o PR vai para a `spine/17`.

## Notas de implementação

## Achados
