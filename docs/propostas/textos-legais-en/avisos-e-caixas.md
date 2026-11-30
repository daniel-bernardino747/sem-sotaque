# Avisos e caixas que aparecem junto dos textos legais

**Proposta, sem uso no app.** A coluna em português copia o app de hoje. Trechos como `{x}` são valores que o app preenche. Quando a #20 já tem o texto em `src/app/casa/_textos/`, o inglês é o mesmo. Se um mudar na aprovação, mude os dois.

## Consentimento geral

Telas: `consentimento.tsx` e, nas partes marcadas, `consentimento-completo.tsx`.

| Português | Inglês |
|---|---|
| Antes de começar | Before you start |
| Eu sou o Daniel, dev como você. Vou te perguntar sobre o que você fez, em português, até cada linha do seu currículo ter um resultado que você defende numa entrevista. No fim, você recebe o currículo em inglês, em PDF. (**texto de hoje; a #27 usa o do protótipo**) | I'm Daniel, a developer like you. I'll ask you about what you've done, in Portuguese, until every line of your résumé has a result you can defend in a job interview. At the end, you get the résumé in English, as a PDF. |
| De 20 a 40 min | 20 to 40 min |
| Pode parar e voltar quando quiser | You can stop and come back whenever you want |
| Nenhum número inventado | No made-up numbers |
| O resto está nos **termos de uso** e na **política de privacidade**. (também no completo) | The rest is in the **terms of use** and the **privacy policy**. |
| Li e concordo com o que está escrito acima. (também no completo) | I have read and agree to the text above. |
| Pode ler para melhorar o produto. | Allow reading to improve the product. |
| O Daniel lê a conversa, os currículos e as vagas para achar onde a ferramenta erra. Opcional, e dá para desligar na sua página quando quiser. | Daniel reads the interview, the résumés and the jobs to find where the tool goes wrong. Optional, and you can turn it off on your page whenever you want. |
| Começar / Começando… | Start / Starting… |
| Antes de continuar (no completo) | Before you continue |
| Continuar / Continuando… (no completo) | Continue / Continuing… |

O parágrafo do consentimento completo que começa com "Na rodada grátis" é um texto da rodada e fica para o passo 31.

## Consentimento das vagas

Tela: `vaga-nova.tsx`.

| Português | Inglês |
|---|---|
| Antes da primeira vaga | Before your first job |
| Aceito, colar a vaga | I accept, paste the job |
| Agora não | Not now |

"Before your first job" também pode significar "antes do seu primeiro emprego".

Os textos de vaga que citam estes botões usam: "Já usei" → "I've used it"; "Não usei" → "I haven't used it".

## "Pode ler", depois do consentimento

Telas: `casa.tsx` e `conta.tsx`. O inglês é o de `_textos/conta.ts`.

| Português | Inglês |
|---|---|
| Para melhorar o produto | To improve the product |
| O Daniel pode ler a sua conversa, os seus currículos e as suas vagas, para achar onde a ferramenta erra. | Daniel can read your interview, your résumés and your jobs, to find where the tool goes wrong. |
| Ninguém lê o que você conta aqui. Se quiser ajudar, o Daniel lê a conversa, os currículos e as vagas para achar onde a ferramenta erra. | Nobody reads what you tell me here. If you want to help, Daniel reads the interview, the résumés and the jobs to find where the tool goes wrong. |
| Pode ler | Allow reading |
| Não quero mais | Stop allowing it |
| Guardando… | Saving… |

## Assinar

Telas: `sem-acesso.tsx` e `assinar.tsx`.

| Português | Inglês |
|---|---|
| Assinar a Clio | Subscribe to Clio |
| R$ 99 por trimestre, no cartão. É o preço do beta, e ele fica travado enquanto a sua assinatura estiver ativa. | R$ 99 per quarter, by card. This is the beta price, and it stays locked in while your subscription is active. |
| 15 vagas por trimestre, cada uma com até 3 versões | 15 jobs per quarter, each with up to 3 versions |
| Cancela quando quiser: o acesso vai até o fim do trimestre pago | Cancel whenever you want: your access lasts until the end of the paid quarter |
| Nos 7 dias depois de assinar, devolvo tudo: é só me mandar um e-mail | In the 7 days after you subscribe, I refund everything: just send me an email |
| Assinar por R$ 99/trimestre | Subscribe for R$ 99/quarter |
| Abrindo o pagamento… | Opening payment… |
| Não deu para abrir o pagamento. Tente de novo. | Couldn't open the payment page. Try again. |
| O pagamento é pelo Stripe. Eu não vejo o número do seu cartão. | Payment is through Stripe. I don't see your card number. |
| Ao assinar, você concorda com os **termos de uso**. O que acontece com os seus dados está na **política de privacidade**. | By subscribing, you agree to the **terms of use**. What happens to your data is in the **privacy policy**. |
| O que você me contou continua seu, com ou sem assinatura: **Baixar meu Corpus**. | What you told me is still yours, with or without a subscription: **Download my Corpus**. |
| Recebi o seu pagamento | I received your payment |
| A sua página abre em alguns segundos. | Your page opens in a few seconds. |
| O pagamento não passou | The payment didn't go through |
| O Stripe não conseguiu cobrar o trimestre no seu cartão. Atualize o cartão e a sua página abre de novo. | Stripe couldn't charge your card for the quarter. Update your card and your page opens again. |
| Gerenciar assinatura / Abrindo… | Manage subscription / Opening… |

## Apagar

Telas: `apagar-dados.tsx`, `apagar-vaga.tsx` e, depois de apagar, `apagado.tsx`. Para apagar os dados, o inglês é o de `_textos/apagar.ts`.

| Português | Inglês |
|---|---|
| Apagar meus dados | Delete my data |
| Apagar tudo? | Delete everything? |
| O seu currículo, as respostas e o currículo gerado somem para sempre, e a sua conta sai junto. | Your résumé, your answers and the generated résumé are gone for good, and your account goes with them. |
| O seu currículo, as respostas e o currículo gerado somem para sempre. (`MODO=local`) | Your résumé, your answers and the generated résumé are gone for good. |
| A assinatura é cancelada na hora, e o resto do trimestre não volta: o reembolso só vale nos 7 dias depois de assinar. | Your subscription is canceled right away, and the rest of the quarter isn’t refunded: refunds are only for the 7 days after you subscribe. |
| Não dá para desfazer. | This can’t be undone. |
| Antes, se quiser, **baixe o seu Corpus**: com o arquivo, você traz tudo de volta aqui ou numa instância sua. | If you want, first **download your Corpus**: with the file, you can bring everything back, here or to an instance of your own. |
| Não deu para cancelar a assinatura, então nada foi apagado. Tente de novo. | The subscription couldn’t be canceled, so nothing was deleted. Try again. |
| Sim, apagar tudo / Apagando… / Cancelar | Yes, delete everything / Deleting… / Cancel |
| Apagar esta vaga | Delete this job |
| Apagar esta vaga? | Delete this job? |
| O texto da vaga, os requisitos e o que você marcou somem para sempre. Ela continua contando no limite de vagas. | The text of the job, the requirements and what you marked are gone for good. It still counts toward the job limit. |
| Sim, apagar a vaga / Apagando… / Cancelar | Yes, delete the job / Deleting… / Cancel |
| Seus dados foram apagados | Your data was deleted |
| O currículo, as respostas e tudo o que saiu deles não existem mais. | The résumé, the answers and everything that came out of them no longer exist. |
| A sua conta saiu junto. | Your account went with them. |
| Este link não abre mais nada. (link antigo) | This link doesn't open anything anymore. |
| Obrigado por ter testado. | Thank you for trying it out. |
| Começar de novo (`MODO=local`) | Start over |

## Depoimento

Tela: `fim.tsx`. É um consentimento separado, que a política cita.

| Português | Inglês |
|---|---|
| Pode usar meu depoimento com meu nome para divulgar. | You can use my testimonial with my name for promotion. |
| Sem marcar, o que você escreveu fica só comigo. | If you don't tick this, what you wrote stays only with me. |

## Links e avisos

| Português | Inglês | Onde |
|---|---|---|
| Termos de uso | Terms of use | Rodapé e título da página |
| Política de privacidade | Privacy policy | Rodapé e título da página |
| Privacidade | Privacy | Conta |
| O sem-sotaque agora se chama Clio. É só o nome: a sua conta, os seus dados, o preço e o endereço continuam os mesmos. Os termos e a política de privacidade também passaram a usar o nome novo, e nada mais mudou neles. | sem-sotaque is now called Clio. Only the name changed: your account, your data, the price and the address are still the same. The terms and the privacy policy now use the new name too, and nothing else in them changed. | `AVISO_DO_NOME`, até o fim de 2026 |
