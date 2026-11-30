# Lista de revisão

Para o Daniel e um advogado. **Nada aqui é parecer jurídico.** O português não foi corrigido: esta lista só mostra o que conferir. A comparação com o app foi feita lendo o código em 30/11/2026. A produção e os contratos com fornecedores não foram conferidos.

## Difíceis de traduzir

1. **"Conversa" → "interview".** É o nome da área no protótipo, mas "interview" também é entrevista de emprego. Nos termos, "entrevista" virou "job interview". "No chat" continua "in the chat".
2. **"Vaga" → "job".** É o nome usado na landing e no protótipo. Fora de contexto, "15 jobs" pode parecer uma oferta de 15 empregos, e "Before your first job", antes do primeiro emprego. A alternativa é "job posting" nos textos legais.
3. **"Trimestre" → "quarter".** Pode parecer um trimestre do calendário (janeiro a março), mas o período é o da Assinatura. A alternativa, "three-month period", diz mais que o português.
4. **"Pode ler" → "Allow reading".** Precisa ser igual no texto, na caixa e no botão. Veja a diferença 2 de [`avisos-e-caixas.md`](avisos-e-caixas.md).
5. **"O que você contar" → "what you tell".** Fica menos natural que "what you share", mas "share" pode parecer compartilhar com outras pessoas.
6. **"Já rendeu o suficiente" → "has already yielded enough".** É literal e pouco natural. "Has been covered well enough" seria mais claro, mas poderia mudar o critério.
7. **"Só números" → "only numbers".** Continua tão absoluto quanto o português. Veja o item 6 de "Onde o português não parece bater com o app".
8. **"Sai" e "passa".** "Os currículos que saem daqui" virou "that come out of here". "Por onde passa" virou "Where it goes", e "com quem os dados passam", "Who the data goes to".
9. **"Travado" → "locked in".** Conferir se a promessa sobre o preço continua com o mesmo alcance.
10. **"Eu falo com você sobre o que você pagou" → "I'll talk to you about what you paid".** Nenhum dos dois promete reembolso.
11. **"Vale o que for mais protetor para você" → "whatever protects you more applies".** A promessa continua tão ampla quanto no português.
12. **"Eu" e "o Daniel".** Os textos alternam entre os dois, e a tradução mantém isso. "I" pode confundir quem fala: o Daniel, a empresa ou a Clio. A Clio como produto é "it"; a personagem da landing é "she".
13. **"Na sua página" → "on your page".** O nome não existe no menu novo, que tem Início e Conta.
14. **"Corpus"** ficou sem tradução e sem explicação, como no português.
15. **"Última atualização".** A tradução repete a data do português. Falta decidir se ela terá uma data própria.
16. **"Ainda não passaram por um advogado".** A tradução mantém a ressalva. Se a revisão acontecer, decidir se essa frase muda **nas duas línguas**. Nesse caso, veja [`aviso-previo.md`](aviso-previo.md).
17. **"Levar uma cópia" → "take a copy with you".** Não cita um direito específico. Veja a portabilidade na tabela da LGPD.
18. **"Não é apagado daqui" → "is not deleted from here".** Em inglês, pode parecer que a cópia continua aqui. "Can't be deleted from here" é mais claro, mas troca "não é" por "não pode ser".

## Termos da LGPD

| Português | Proposta | O que conferir com o advogado |
|---|---|---|
| LGPD | LGPD | A sigla ficou sem explicação, como no português. Decidir se a primeira menção deve dizer "Brazil's General Data Protection Law" |
| controladora | controller | Se a tradução está certa e se a empresa é mesmo a controladora |
| aceite | acceptance | O português usa "aceite" e "consentimento". A tradução manteve a diferença, sem dizer se o aceite é um consentimento para a LGPD |
| retirar um consentimento | withdraw a consent | Como fazer isso em cada caso. "Não quero mais" só desliga o "Pode ler", e as vagas não têm um botão para retirar o aceite |
| confirmar se eu tenho dados seus; ver quais são | confirm whether I have data about you; see what it is | Se equivalem a confirmação e acesso (art. 18) |
| corrigir; apagar | correct; delete | Se equivalem a correção e eliminação, e o que pode continuar guardado |
| levar uma cópia | take a copy with you | Se equivale a portabilidade ou só a uma cópia |
| saber com quem eles passam | know who it goes to | Se equivale à informação sobre compartilhamento |
| art. 18; até 15 dias | art. 18; within 15 days | Se a lista de direitos está completa e se o prazo vale para todos os pedidos |
| ANPD, a Autoridade Nacional de Proteção de Dados | the ANPD, the National Data Protection Authority (nome em português entre parênteses) | O nome oficial em inglês. O nome em português entre parênteses foi mantido para identificação |
| os seus dados saem do país | your data leaves the country | Se o texto informa o bastante sobre a transferência internacional e a base usada (art. 33) |
| sem nada que identifique você | with nothing that identifies you | Se o que fica guardado pode ser descrito assim. Veja o item 8 da próxima seção |
| sem o seu nome nem o nome das empresas | without your name or the names of the companies | Se a frase dá uma garantia maior que a troca automática de nomes. Veja o item 3 da próxima seção |
| 18 anos ou mais | 18 or older | Se o texto basta. O app não pede a idade |

## Termos do Código de Defesa do Consumidor e do contrato

| Português | Proposta | O que conferir com o advogado |
|---|---|---|
| Código de Defesa do Consumidor | Consumer Protection Code (nome em português entre parênteses na primeira vez) | O nome em inglês. O nome em português foi mantido para identificação |
| vale a lei | the law prevails | Se "prevails" equivale a "vale" |
| desistir; devolvo tudo; art. 49 | change your mind; refund everything; art. 49 | Se "change your mind" basta para o direito de arrependimento |
| nos 7 dias depois de assinar | in the 7 days after you subscribe | Como contar o prazo e quando ele começa |
| renova sozinha; não há reembolso do tempo que sobrar | renews automatically; no refund for the time left | Se a informação sobre a renovação e o cancelamento basta |
| nota fiscal | invoice (nota fiscal) | "Invoice" pode ser só uma fatura. Por isso, o nome em português foi mantido |
| o preço não muda enquanto a assinatura estiver ativa | the price doesn't change while your subscription is active | O que conta como assinatura ativa, inclusive quando um pagamento falha |
| eu não garanto entrevista nem emprego | I don't guarantee a job interview or a job | Se "entrevista" precisa mesmo da palavra "job" em inglês. Ela evita confusão com a conversa |
| pode sair do ar; eu falo com você sobre o que você pagou | may be unavailable; I'll talk to you about what you paid | Se a informação sobre falhas no serviço basta |
| LTDA, CNPJ, CEP e endereço | Iguais ao português | Se é preciso explicar LTDA, CNPJ e CEP em inglês |
| foro da cidade onde você mora | courts of the city where you live | Se o sentido jurídico de "foro" foi mantido, inclusive para quem mora fora do Brasil. "Pode" continua opcional: "can" |
| valem as leis do Brasil | the laws of Brazil apply | Se funciona para quem mora fora do Brasil |

A frase sobre qual língua vale está em [`lingua-que-vale.md`](lingua-que-vale.md), **pendente de um advogado**.

## Onde o português não parece bater com o app

Nenhum item foi corrigido, nem no texto nem no código. **Os itens 1 a 4 e o 19 são os mais importantes.**

1. **O redesenho muda o lugar dos botões, mesmo só em português.** Os textos dizem:
   - "Apagar meus dados" fica no rodapé de toda tela;
   - "Gerenciar assinatura" fica no rodapé da página;
   - "Pode ler" fica na página, em "Para melhorar o produto".

   A V3 e a #20 levam os três para a Conta. O `v4` já foi aceito e não pode mudar. Antes do lançamento, decidir se o botão de apagar continua no rodapé ou se é preciso uma versão nova do consentimento. **Isso não depende do inglês.** Já hoje, as telas públicas (`/`, `/entrar`, `/termos`, `/privacidade`) não têm "Apagar meus dados".
2. **A TypeSafe recebe mais do que "trechos das suas respostas".** A política e o `v4` só citam esses trechos. Conforme a etapa, `src/avaliador/index.ts` também envia:
   - as perguntas e as respostas da etapa;
   - a descrição das histórias, inclusive as que vieram do currículo importado;
   - as linhas originais do currículo;
   - os resultados, o cargo e as tecnologias;
   - as anotações que o modelo faz sobre outros assuntos citados na conversa;
   - **na conversa da vaga, o texto de um requisito marcado como "já usei".**

   O `vagas-v2` só cita a Anthropic como destino do texto da vaga e do que sai dele. A política também não diz que a TypeSafe recebe algo da vaga.
3. **O nome da pessoa pode ir para a TypeSafe.** `pseudonimo.ts` procura o nome na primeira linha do currículo e, se não achar, usa o cabeçalho. **Um nome todo em maiúsculas, como "RODRIGO LIMA", não é reconhecido.** O cabeçalho só é pedido antes da primeira geração, então pode não existir ainda na primeira conversa. Num teste com esse nome inventado e sem cabeçalho, "oi, sou Rodrigo" não mudou, e a conferência do envio não barrou o texto. Com "Rodrigo Lima", o nome foi trocado.

   As organizações que o app conhece também são trocadas. Um cliente, colega ou empresa citado só numa resposta pode não ser reconhecido. O texto diz, sem ressalvas, "sem o seu nome nem o nome das empresas".
4. **Uma mensagem de erro pode guardar texto do currículo ou da conversa.** A política promete "nunca o texto da sua conversa ou do seu currículo". A tabela `erros` cumpre isso: guarda só o tipo e o lugar do erro. Outros registros podem guardar mais:
   - **Log do container, na importação:** `registrarErro` escreve a mensagem inteira no log. Se a conferência da importação falhar, ela pode trazer até 60 caracteres de cada linha que o modelo devolveu como original (`src/import/extracao.ts`).
   - **Log do container, no banco:** quando uma consulta falha, o Drizzle instalado põe os valores dela na mensagem. Se a falha acontecer ao gravar uma resposta ou um currículo, e o erro passar por `registrarErro`, o texto pode ir para o log. A retenção desse log não foi conferida.
   - **`geracoes.erro`:** guarda até 500 caracteres da mensagem, sem limpeza em 90 dias.
   - **`decisoes_avaliador.erro`:** quando a conferência barra um envio à TypeSafe, guarda o nome ou a empresa que encontrou. Também não tem limpeza em 90 dias, e "Apagar esta vaga" não apaga essas decisões.
   - **`chamadas_llm.erro`:** guarda a mensagem de erro da chamada ao modelo, sem limpeza em 90 dias.

   "Apagar meus dados" limpa os três campos do banco, mas não o log. Isso vem da leitura do código. Os logs e o banco de produção **não foram olhados**, então não se sabe se já aconteceu.

   O prazo de 90 dias também tem falhas:
   - A limpeza da tabela `erros` só roda quando outro erro é registrado. Sem erros novos, um registro pode passar dos 90 dias.
   - "Tentar de novo" e `turno_ocupado` ficam em `eventos`, sem esse prazo. A política não cita o `turno_ocupado`, e o `v4` não cita nenhum dos dois.
5. **Alguns dados guardados não estão na política:**
   - a origem, o apelido e quem indicou a pessoa (`testers`);
   - as notas que o Daniel escreve sobre a sessão (`notas_daniel`);
   - as perguntas de entrevista criadas para uma vaga (`perguntas_entrevista`), que a pessoa não vê;
   - as decisões do avaliador;
   - a conversa da vaga, a senioridade e a língua da vaga (o `vagas-v2` também não cita esses dados);
   - nas sessões antigas, o contato e as respostas sobre preço do fechamento do v0.
6. **Sem "Pode ler", o painel mostra mais do que "o seu nome e só números".** Ele também mostra a origem, o estado, as datas, os eventos, a versão do consentimento, o resumo do avaliador, os erros ligados à sessão e as notas do Daniel. Nas sessões antigas, também pode mostrar o contato e as respostas do v0. "Só números" também vale para quem opera o painel, não para quem tem acesso direto ao banco.
7. **Nem sempre dá para desligar "Pode ler" na própria página.** A política diz "quando quiser". A ação funciona sem Assinatura, mas quem está sem ela só vê a tela de assinar, sem o botão (passo 22, Achados). A #20 pode resolver isso na Conta; conferir.
8. **Depois de apagar, ficam mais dados do que a política lista:**
   - o estado da sessão, outras datas (como a do "Pode ler") e o hash do link antigo;
   - as linhas das vagas sem o texto, com língua, estágio, candidatura e datas;
   - os eventos das vagas e as datas, os tempos e os tokens das chamadas ao modelo;
   - os IDs dos eventos do Stripe, sem ligação com a conta nessa tabela.

   A tela depois de apagar diz que "tudo o que saiu deles" não existe mais. Ela não fala do que fica, do backup nem da TypeSafe.

   Mesmo sem conteúdo, o advogado precisa avaliar se isso cabe em "sem nada que identifique você". O `vagas-v2` diz que "fica só a contagem" da vaga apagada, mas essas linhas, esses eventos e os custos ficam.
9. **Apagar uma vaga não apaga o que a conversa dela acrescentou ao Corpus.** A conversa e os currículos da vaga são apagados, mas as histórias, os números e as tecnologias continuam (passo 16). O `vagas-v2` e a confirmação de apagar não dizem isso.
10. **Nem toda linha do currículo tem número.** Os termos prometem "um número de verdade em cada linha". O app também aceita um resultado `qualitativo`, sem número.
11. **O direito aos 7 dias e apagar a conta.** "Apagar meus dados" cancela a assinatura, mas não faz o reembolso, nem dentro dos 7 dias. A pessoa ainda precisa pedir por e-mail, e a ligação entre a conta e o Stripe já foi apagada do banco. Os termos só falam do que acontece depois dos 7 dias, e a confirmação não diz para pedir o reembolso antes.
12. **A entrada diz "não mando e-mail", mas a nota fiscal vai por e-mail,** segundo os termos. O aviso da rodada também vai usar e-mail (passo 30). O protótipo já tira essa frase.
13. **Stripe.** O app também envia um identificador da conta, que não está na política. O e-mail só é enviado quando o app o tem e a pessoa ainda não é cliente no Stripe. A tela de pagamento está sempre em português (`locale: 'pt-BR'`), mesmo para quem usar o app em inglês.
14. **A lista de cookies precisa incluir o da língua** antes de ele ser usado (V22, #21). Veja [`aviso-previo.md`](aviso-previo.md). O painel do Daniel também usa um cookie de 30 dias, mas só para quem entra nele.
15. **Três afirmações não dão para confirmar pelo código:**
    - **O compromisso de não treinar modelos e o local de cada fornecedor:** conferir nos termos atuais da Anthropic, da TypeSafe, do Stripe e da Hostinger. A frase sobre transferência internacional também não cita GitHub nem Google.
    - **O backup de até 14 dias:** o passo 22 não conferiu se o Coolify também faz backups.
    - **Apagar de novo depois de restaurar um backup:** não há uma rotina para isso (passo 22, Achados).
16. **Uma cópia completa dos dados é feita à mão.** A política promete responder em até 15 dias. O arquivo do Corpus não inclui a conversa, as vagas, os currículos nem os dados do item 5.
17. **A idade mínima só está nos textos.** O app não pergunta a idade, e a caixa do consentimento não fala dela.
18. **O consentimento resume menos do que a política guarda.** Em "O que fica guardado", o `v4` não cita o cabeçalho, as indicações, o depoimento, os custos nem os dados da assinatura. Conferir se o link para a política basta.
19. **Os contatos de quem é indicado:**
    - **Uso:** o app diz que o Daniel vai falar com a pessoa indicada e contar quem a indicou. Na política, "Para que" não cita esse uso, e nada explica como essa pessoa, que não aceitou nada, é informada ou pode pedir para apagar os dados.
    - **Exclusão:** "Apagar meus dados" só apaga as indicações **feitas pela conta**. Se outra pessoa indicou quem apagou a conta, o nome e o contato continuam guardados. A política diz que não fica nada que identifique a pessoa.

## Para o Daniel decidir (#35)

1. **O que fazer com os itens 1 a 4 e o 19 da seção anterior.** O item 1 precisa de uma decisão antes do lançamento do redesenho, **mesmo só em português**. Os itens 2 a 4 e o 19 já valem para o app no ar e não dependem do inglês.
2. **Como registrar o aceite das vagas.** Hoje, o app grava só a data (`vagas_consentiu_em`), sem a versão nem a língua. Assim, não dá para provar se a pessoa leu `vagas-v2` em português ou em inglês. As opções, descritas no PR #41, são uma coluna nova, um evento ou manter esse texto só em português. A última esbarra na V24: ninguém pode aceitar um texto que não lê. Nenhuma coluna foi criada.
3. **O que fazer com o novo aceite do v1.** A #34 não inclui a tradução do `v2` (`REACEITE_VERSAO`), de `MUDOU_NO_V2` nem dos botões dessa tela. É preciso traduzir tudo ou manter a tela em português, gravando `v2`. A #27 segue a segunda opção se o texto em inglês não existir, mas isso também esbarra na V24. Antes, conferir se alguma sessão ainda depende dessa tela.
4. **A frase sobre qual língua vale** (advogado).
5. **O aviso para quem já tem conta:** texto, data e como avisar quem está sem Assinatura.
6. **As diferenças em relação ao protótipo,** principalmente o nome da caixa "Pode ler" em inglês. Veja [`avisos-e-caixas.md`](avisos-e-caixas.md).
7. **O aviso da rodada** que aparece no consentimento completo. A tradução dele fica para o passo 31.
