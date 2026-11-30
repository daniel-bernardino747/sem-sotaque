# 30: A fundação da rodada: o direito, o consentimento e a limpeza de 90 dias

## Objetivo

A fundação da rodada grátis (`docs/decisoes.md`, "A rodada grátis"): o direito a uma rodada por Conta e por e-mail, com o login que já existe (GitHub e Google), o consentimento que diz o prazo de guarda e a tarefa que apaga, 90 dias depois, quem fez a rodada e não assinou. Sem o login com LinkedIn (passo 33), a rodada em si (passo 31) nem a página e a porta de entrada (passo 32).

## Ler antes

- `docs/decisoes.md`: "A rodada grátis" (R1–R3, R11, R13), Q11, Q15, Q16, C6
- `CONTEXT.md`: Conta, Tester, Sessão, Arquivo do Corpus
- `src/conta/oauth.ts` e as rotas `src/app/api/auth/`: GitHub e Google pelo `arctic`
- `src/db/schema.ts`: `contas` (um provedor por Conta, `contas_provedor_id_no_provedor`), o enum `provedor`, `testers`, `sessoes`
- `src/conteudo/consentimento.ts` e o `consentimento-v4.md`; `src/conteudo/privacidade.md`
- `src/app/casa/_telas/apagar-dados.tsx` e o caminho de "Apagar meus dados"

## Decisões (grilling de 2026-11-23, revistas em 2026-11-30)

1. **O login é o que já existe**, GitHub e Google (R1). A experiência vem da pessoa, no passo 31.
2. **Uma rodada por Conta e por e-mail, só para quem está começando e nunca assinou** (R2). A Conta sem e-mail não tem direito à rodada. O e-mail só serve para recusar, nunca para juntar Contas.
3. **Sem ligar contas** (R3). A tela de entrada ganha "Fez a rodada grátis? Entre com a mesma conta".
4. **O consentimento da rodada** (R11) é um texto próprio, versionado como os outros: o que é guardado, quem mais lê (Anthropic e TypeSafe, como no v4), o prazo de 90 dias sem Assinatura, o aviso por e-mail e o Arquivo do Corpus.
5. **A limpeza** (R11): 90 dias ou mais depois do aceite do texto da rodada, e 7 dias ou mais depois do envio do aviso, sem nunca ter tido Assinatura, a Conta e tudo dela somem pelo mesmo caminho de "Apagar meus dados". Uma Assinatura em qualquer momento cancela a limpeza.
6. **Só no `MODO=hospedado`** (R13): no `local`, ninguém tem direito à rodada.

## Fazer

1. **O direito à rodada:** onde ele fica no banco (escolha e explique nas notas), `podeFazerRodada` e o registro de que a rodada foi usada, que não deixa passar duas ao mesmo tempo. Teste primeiro (`tdd`).
2. **A tela de entrada:** a frase da decisão 3. Ela só entra no ar quando a rodada existir (31 e 32).
3. **O consentimento da rodada:** o texto novo em `src/conteudo/`. **O texto espera o sim do Daniel** (como nos passos 26 e 27): escreva a proposta nas notas e não suba sem ele. O mesmo vale para a mudança na política de privacidade (a rodada, a regra de uma por e-mail, o prazo de 90 dias, o serviço de e-mail).
4. **O e-mail transacional:** o app não tem (Q11). Proponha nas notas o serviço (onde fica o dado, o que ele guarda, o custo) e **espere o sim do Daniel antes de integrar**. O aviso de 7 dias leva o link para baixar o Arquivo do Corpus.
5. **A limpeza:** uma tarefa agendada (como o app agenda hoje, ou proponha) que acha as Contas que aceitaram o texto da rodada e nunca assinaram, manda o aviso a partir dos 83 dias e apaga conforme a decisão 5. Teste com o relógio controlado.
6. **O painel:** quantas Contas fizeram a rodada e quantas foram apagadas pela limpeza (sem dado de pessoa).

## Fora do escopo

O login com LinkedIn (33). A rodada em si e os tetos (31). A página da rodada e a porta de entrada na landing (32). Ligar contas de provedores diferentes. Ler perfil pela URL.

## Pronto quando

- [x] Uma Conta com e-mail faz uma rodada só. Sem e-mail, ou com um e-mail que já fez a rodada por outro login, ela não faz nenhuma (teste).
- [x] Dois pedidos ao mesmo tempo com o mesmo e-mail dão uma rodada só (teste).
- [x] Quem já usa o app com outro consentimento, ou já teve uma Assinatura, não faz a rodada (teste).
- [x] A limpeza avisa a partir dos 83 dias e apaga quem nunca assinou, com 90 dias ou mais do aceite e 7 ou mais do aviso. Sem aviso enviado, ela espera. Ela não toca em quem já assinou (teste com o relógio controlado).
- [x] Quem assina depois da rodada aceita o v4 antes de continuar (teste).
- [x] No `MODO=local`, ninguém tem direito à rodada (teste).
- [x] O texto do consentimento, a política e o serviço de e-mail têm o sim do Daniel.
- [ ] `npm run typecheck` e `npm test` passam.

## Notas de implementação

**Feito até aqui (2026-11-30):** o direito à rodada, o texto do consentimento, o envio pela Resend, a limpeza e o consentimento completo para quem assina. **Faltam:** a frase na tela de entrada; a política, os termos e a faixa no app (com 31 e 32, e a faixa 7 dias antes); o painel; e a preparação da produção, abaixo.

**Antes de ligar a limpeza em produção:**
1. Verificar o domínio `semsotaque.teamdbsolutions.com` na Resend, com o rastreio desligado.
2. Criar uma chave só de envio, presa a esse domínio, e pôr em `RESEND_API_KEY` no Coolify.
3. Mandar um aviso de teste de verdade. **O envio só foi testado com resposta falsa.** Confira se as respostas vão para hello@teamdbsolutions.com: na documentação, o campo `reply_to` só aparece numa nota.
4. No modo de teste do Stripe, conferir o `fecharCheckouts` com um Checkout aberto e um pago. **Ele também só foi testado com o Stripe falso.**
5. Definir com um advogado a base da transferência internacional ("O serviço de e-mail", abaixo).
6. Rodar com `--simular` e conferir os números antes de criar a tarefa diária no Coolify (`docs/deploy.md`).

- **O direito fica na tabela `rodadas`** (migração `0021_rodadas.sql`), não numa coluna da Conta. A chave é a Conta, e o e-mail é único: as duas chaves do banco garantem a regra, mesmo com pedidos ao mesmo tempo. O e-mail entra sem espaços nas pontas e em minúsculas, como estava no começo da rodada. Se o e-mail da Conta mudar depois, a rodada continua presa ao antigo; o aviso da limpeza deve usar o atual (`contas.email`).
- **Para a tela:** `podeFazerRodada(contaId)`. **Para começar a rodada (31):** `usarRodada(contaId)`, que devolve `false` quando não há direito. O passo 31 só chama o modelo depois de `usarRodada` devolver `true`, e não decide nada só com `podeFazerRodada`.
- **Os 90 dias** contam de `sessoes.consentiu_em`, com um texto `rodada-*` (regra 2, abaixo), não de `rodadas.created_at`. O dia do aviso fica em `sessoes.rodada_avisada_em` (migração `0022`) e some quando a Conta é apagada.
- **A limpeza:** `limparRodadas` (`src/rodada/limpeza.ts`), com o envio e o Stripe passados de fora. O comando é `npm run limpar-rodadas`, com `-- --simular` para só contar. Sem `--simular`, ele apaga de verdade. `src/db/rodada.ts` decide quem entra e quando.
- **Contra apagar quem pagou:** antes de apagar, `fecharCheckouts` fecha os Checkouts abertos. Se algum dos últimos 5 dias já foi pago, a Conta fica. Depois, `apagarSessao(…, { limpeza })` trava a Conta e confere tudo de novo na mesma transação que apaga. Se o Stripe falhar, a Conta também fica.
- **Para o painel:** quem foi apagado pela limpeza tem `motivo: 'limpeza'` no evento `apagou`. As falhas ficam em `erros`, como `rodada_aviso` e `rodada_limpeza`, sem o e-mail. Quantos fizeram a rodada não dá para contar só por `rodadas`, porque a linha some com a Conta: o passo 31 precisa de um evento.
- **Quem assina depois da rodada:** `antesDaCasa` devolve `consentimento_completo` até a pessoa aceitar o v4. A etapa em que ela estava e o "Pode ler" não mudam. Essa checagem só acontece para quem tem Assinatura. **O passo 31 precisa abrir as telas da rodada sem passar por ela.**
- **Quem já usa o app fica de fora:** `podeFazerRodada` e `usarRodada` exigem uma Sessão em `novo` ou com um consentimento `rodada-*` (`textoDaRodada`), e nenhuma linha em `assinaturas`, nem de uma Assinatura encerrada.
- **`MODO=local`:** a Conta local não tem e-mail, então já fica de fora.
- **"Apagar meus dados"** leva a linha de `rodadas` junto com a Conta (cascade).

### Propostas (2026-11-30)

**O Daniel aprovou tudo em 2026-11-30:** as quatro regras, os textos, o remetente e a Resend. O consentimento está em `consentimento-rodada-v1.md`, e o e-mail, em `src/rodada/limpeza.ts`; nenhum dos dois está em uso. A política, os termos e a faixa continuam só aqui. Os textos só vão ao ar junto com a rodada (31 e 32), porque até lá eles descreveriam algo que não existe.

#### As quatro regras (aprovadas)

1. **A rodada é só para quem está começando:** a Sessão não aceitou nenhum texto, ou aceitou só o da rodada, e a Conta nunca teve Assinatura (nenhuma linha em `assinaturas`). Sem isso, um Tester do v0 que fizesse a rodada e não assinasse perderia na limpeza tudo o que já tinha contado.
2. **Os 90 dias contam do aceite do texto da rodada** (`sessoes.consentiu_em`, com uma versão `rodada-*`), não do começo da rodada. Quem aceita, cola a experiência e desiste antes da primeira pergunta também já tem dado guardado. Uma linha em `assinaturas`, mesmo de uma Assinatura encerrada, tira a Conta da limpeza.
3. **Sem aviso, não há limpeza:** a Conta só é apagada 90 dias ou mais depois do aceite **e** 7 dias ou mais depois de o serviço aceitar o envio do aviso. Se o envio falhar, a tarefa tenta de novo no dia seguinte, e a limpeza espera. Um e-mail que volta depois conta como enviado.
4. **Quem assina depois da rodada aceita o v4 antes de continuar.** O texto da rodada fala de uma experiência e de 90 dias; o v4 fala do produto inteiro. A escolha do "Pode ler" continua valendo.

#### O consentimento da rodada (`consentimento-rodada-v1.md`, versão `rodada-v1`)

A caixa "Pode ler" aparece embaixo, desmarcada, com os links para os termos e a política, como no v4.

> O que acontece com o que você contar na rodada grátis:
>
> **O que fica guardado:** a sua última experiência (se você enviar um PDF, só o texto dela fica; o arquivo e o resto são descartados depois da leitura), as suas respostas e quanto tempo você levou em cada uma, a frase em inglês que sai daqui, o nome e o e-mail da conta com que você entrou e, quando algo dá errado, o tipo do erro e a tela em que ele aconteceu, por 90 dias (nunca o que você escreveu). O e-mail também serve para saber se você já fez a rodada: é uma por pessoa.
>
> **Por quanto tempo:** se você não assinar, eu apago a sua conta e tudo o que está nela 90 dias depois deste aceite. Antes, eu te mando um e-mail, e só apago depois de pelo menos 7 dias. Se o envio do aviso atrasar, a limpeza espera. Até lá, você pode baixar o que contou, em "Baixar meu Corpus", mesmo sem assinar. Se você assinar, esse prazo deixa de valer, mesmo que você cancele depois.
>
> **Quem lê:** ninguém lê a conversa nem o resultado, a não ser que você marque a caixa "Pode ler" aqui embaixo ou compartilhe a página do resultado. Sem isso, o Daniel, que fez esta ferramenta, vê o seu nome e só números: quantas perguntas, quantos "não sei", quanto tempo e quanto custou.
>
> **A página do resultado:** só você vê, até clicar em "Compartilhar". Compartilhada, ela mostra o seu primeiro nome, a linha de antes e a de depois, para qualquer pessoa que tiver o link. Antes de compartilhar, você vê exatamente o que vai aparecer, e pode tirar a página do ar quando quiser. Se alguém copiar ou fotografar a página antes disso, eu não consigo apagar a cópia.
>
> **Por onde passa:** a experiência que você colar, ou o PDF inteiro, e as suas respostas vão para a API da Anthropic, a empresa do Claude, que é o modelo que faz as perguntas e escreve a frase. O e-mail de aviso sai pela Resend, uma empresa americana de envio de e-mails, que recebe o seu endereço e o texto do aviso, sem nada da sua carreira. A Resend diz que guarda os dados dos e-mails por 30 dias, nos Estados Unidos.
>
> **Quem mais lê:** trechos das suas respostas, sem o seu nome nem o nome das empresas, vão para a TypeSafe, uma empresa americana cujo modelo decide quando um assunto já rendeu o suficiente. A TypeSafe diz que não treina modelos com o que recebe, mas não publica por quanto tempo guarda esses dados. Apagar os seus dados aqui, por você ou pelo prazo, não apaga o que já foi para lá, nem antecipa os 30 dias da Resend.
>
> **O que não acontece:** nada do que você contar entra em post, demo ou material de divulgação sem o Daniel te pedir de novo, caso a caso.
>
> **Apagar:** você pode apagar tudo a qualquer momento, pelo botão "Apagar meus dados" no rodapé de toda tela, ou pedindo por e-mail em hello@teamdbsolutions.com.

**O que isto pede ao passo 31:** com um PDF, guardar só o texto da última experiência (hoje `texto_extraido` guarda o PDF inteiro) e deixar "Apagar meus dados" e "Baixar meu Corpus" nas telas da rodada. Se o passo 31 não fizer assim, o texto muda antes de ir ao ar.

#### A política de privacidade (`privacidade.md`)

A data de "Última atualização" passa a ser a do deploy.

- **"O que eu guardo", depois do item "Da sua conta":**

  > - **Da rodada grátis:** a sua última experiência, as suas respostas, o resultado, o dia em que você aceitou, o dia em que a rodada começou, o dia do aviso por e-mail e se a página do resultado está compartilhada. Se você enviar um PDF, só o texto da última experiência fica. O seu e-mail fica junto da rodada, porque é uma por e-mail.

- **"Para que", o primeiro item passa a ser:**

  > - Fazer as perguntas e escrever o seu currículo, que é o serviço que você assinou, ou a frase da rodada grátis.

  **E um item novo depois dele:**

  > - Conferir se a sua conta ou o seu e-mail já fez a rodada grátis e te avisar antes de apagar os dados dela. Eu não uso o seu e-mail para propaganda.

- **"Quem lê", no fim do primeiro parágrafo:**

  > A página do resultado da rodada grátis é só sua até você compartilhar. Compartilhada, qualquer pessoa com o link vê o seu primeiro nome, a linha de antes e a de depois, nunca a conversa, de onde veio cada número, a sua foto ou o seu sobrenome. Eu peço aos buscadores que não mostrem a página, e você pode tirá-la do ar quando quiser. Quem a copiou antes disso fica com a cópia.

- **"Com quem os dados passam", depois do Stripe:**

  > - **Resend** (Estados Unidos): recebe o seu e-mail e o texto do aviso de que os dados da rodada grátis vão ser apagados, sem nada da sua carreira. A Resend diz que guarda os dados dos e-mails por 30 dias.

  **E a frase depois da lista passa a ser:**

  > Anthropic, TypeSafe, Stripe e Resend ficam fora do Brasil, então os seus dados saem do país para que o serviço funcione.

- **"Por quanto tempo": "Enquanto a sua conta existir." passa a ser:**

  > Enquanto a sua conta existir. **Se você aceitou a rodada grátis e nunca assinou,** eu apago a conta e tudo o que está nela, inclusive a página do resultado, 90 dias depois do aceite. Antes, eu mando um aviso para o seu e-mail, e só apago depois de pelo menos 7 dias. Se o envio do aviso atrasar, a limpeza espera. Se o e-mail voltar, a limpeza segue. Se você assinar, esse prazo deixa de valer, mesmo que você cancele depois.

  **Depois de "O que já foi para a TypeSafe não é apagado daqui.":**

  > O aviso enviado pela Resend também não: a Resend diz que guarda os dados dos e-mails por 30 dias.

  O resto do parágrafo não muda: o que fica sem identificar a pessoa e os 14 dias da cópia de segurança valem também para a limpeza.

#### Os termos de uso (`termos.md`)

A data de "Última atualização" também passa a ser a do deploy. **Uma seção nova, depois de "A conta":**

> ## A rodada grátis
>
> Antes de assinar, quem está começando pode testar o sem-sotaque uma vez: até 4 perguntas sobre uma linha da última experiência e uma frase em inglês no fim. Não pede cartão e não vira assinatura sozinha. É uma por conta e por e-mail, e a conta precisa ter um e-mail. Há um limite de rodadas por dia e um limite de uso em cada uma: quando o do dia acaba, novas rodadas não começam; quando o da sua acaba, a conversa para ali. O prazo em que os dados da rodada são apagados está na política de privacidade.

**O que isto pede ao passo 31:** definir o que a pessoa recebe quando o teto da rodada corta a conversa, e ajustar esta frase.

#### O aviso na página de quem já tem conta

A política e os termos prometem avisar antes de mudar. A faixa aparece 7 dias antes, como no passo 26, com a data do deploy mais 7 dias. A rodada só abre nessa data.

> A política de privacidade e os termos mudam em {data}: entra a rodada grátis, para quem ainda está começando. Nada muda no que eu guardo de quem já usa o sem-sotaque.

#### O e-mail de aviso

Vai para o e-mail atual da Conta, em texto simples, sem o nome, a experiência ou o resultado, e sem rastrear abertura nem clique. O remetente sugerido é `sem-sotaque <avisos@semsotaque.teamdbsolutions.com>`, com as respostas indo para hello@teamdbsolutions.com. `{data}` é a primeira data em que a limpeza pode acontecer: a mais tarde entre 90 dias depois do aceite e 7 dias depois deste envio.

> **Assunto:** Seus dados da rodada grátis serão apagados em {data}
>
> Oi!
>
> Você fez ou começou a rodada grátis do sem-sotaque e não assinou. Como combinado no aceite, a partir de {data} eu apago a sua conta e tudo o que está nela, inclusive a página do resultado, se houver.
>
> Para guardar o que você contou, entre com a mesma conta e baixe o seu Corpus antes dessa data: {APP_URL}/casa/exportar
>
> Para continuar de onde parou, assine antes dessa data, e nada é apagado: {APP_URL}/casa
>
> Se você não quer guardar nada, não precisa fazer nada.
>
> Daniel, do sem-sotaque
> hello@teamdbsolutions.com

**Na implementação:** `/casa/exportar` sem login manda para `/entrar`, e o login volta para `/casa`. O link precisa chegar à exportação depois do login, ou a casa sem Assinatura precisa mostrar "Baixar meu Corpus".

#### O serviço de e-mail: Resend

**O Daniel escolheu a Resend em 2026-11-30, porque já tem conta.** O Amazon SES (envio por São Paulo) e o Postmark (Estados Unidos) também foram comparados. Conferido no mesmo dia, nas páginas oficiais:

- **Custo:** [grátis até 100 e-mails por dia e 3.000 por mês](https://resend.com/docs/knowledge-base/account-quotas-and-limits). O limite é da conta toda, então os outros projetos que usam a mesma conta dividem essa cota.
- **Onde ficam os dados:** [nos Estados Unidos, mesmo enviando por São Paulo](https://resend.com/docs/dashboard/domains/regions).
- **O que guarda:** os dados dos e-mails, [por 30 dias, nos planos Free, Pro e Scale](https://resend.com/docs/knowledge-base/account-quotas-and-limits).
- **Pendente antes de ir ao ar:** a Resend [diz que não assina as cláusulas da ANPD](https://resend.com/security). Falta definir, com um advogado, a base da LGPD (art. 33) para a transferência internacional.

**Como ficaria:** o domínio do remetente verificado na Resend, o rastreio de abertura e clique desligado, e uma chave que só envia, e só por esse domínio. A chave fica em `RESEND_API_KEY`, no `.env` e no Coolify, nunca no chat nem no git.

#### A tarefa da limpeza

- **Quando:** uma tarefa agendada do Coolify roda [um comando no container do app](https://coolify.io/docs/core/automation/scheduled-tasks/overview), uma vez por dia. A limpeza dos erros (passo 26) não serve de modelo: ela só roda quando um erro novo é gravado, e aqui o prazo precisa andar mesmo com o app parado.
- **Cada execução:** avisa quem está há 83 dias ou mais do aceite e ainda não foi avisado, e apaga quem cumpre a regra 3. O dia do aviso só é gravado depois de o serviço aceitar o envio. Se gravar falhar, o próximo aviso pode sair repetido, e a data dele é a que vale.
- **Antes de apagar:** confere a Assinatura de novo, com a linha da Conta travada, na mesma transação que apaga. Um Checkout aberto também precisa ser encerrado no Stripe, ou a pessoa pode pagar por uma Conta que já não existe. Se não der para encerrar, a Conta não é apagada naquele dia.
- **Se falhar:** um erro numa Conta não para as outras, e o painel mostra a falha, sem o e-mail nem dado de pessoa. O comando termina com erro, para aparecer no Coolify.
- **Para testar sem apagar:** um modo que só mostra quantas Contas seriam avisadas e apagadas. Em produção, ele roda antes da primeira limpeza.

## Achados

- **O nome mudou depois da aprovação dos textos (passo 29):** o produto agora é a Clio. O aviso por e-mail e o remetente já usam o nome novo. Nos textos acima, "sem-sotaque" vira "Clio" quando eles forem ao ar.
- **A tela de entrada diz "não mando e-mail":** com o aviso da limpeza, isso deixa de ser verdade. Mudar a frase junto com a rodada.

- **Um teste antigo falha quando a suíte roda mais de uma vez no mesmo dia:** em `src/erros/registrar.test.ts`, `limparErrosVencidos` deixa uma linha de 89 dias no banco de testes e conta as das execuções anteriores. Falha sozinho e sem os testes deste passo. Dar um `onde` único a cada execução resolve. Em `src/db/erros-painel.test.ts`, o teste que começa com "counts the frictions" também falha de vez em quando, mesmo sem `rodada.test.ts`. A causa não foi investigada.
- **Uma janela curta que sobrou:** se a pessoa abrir um Checkout novo entre o `fecharCheckouts` e o apagamento, ele continua aberto, e ela pode pagar por uma Conta que já não existe. Para fechar essa janela, `assinar` teria que recusar uma Conta que a limpeza está apagando.

- **Apagar os dados libera outra rodada.** Como o e-mail some com a Conta, a pessoa pode apagar tudo, voltar e fazer outra. Barrar isso pediria guardar o e-mail, ou um hash dele, depois do pedido de apagar. Por ora, quem segura o gasto são os tetos (R5, R12).
