# Decisões

As decisões técnicas do sem-sotaque e o porquê de cada uma. Vieram de três sessões de grilling (2026-10-14, 2026-10-26/27 e 2026-10-28). Os passos de implementação estão em [`steps/`](steps/README.md) e citam as decisões pelo número (decisão 13, P23, Q6).

## O produto

Uma ferramenta web para **dev brasileiro que aplica para vaga internacional, em inglês**. Ela tira o "sotaque brasileiro" do currículo: o dev conta a carreira em português, o produto o interroga até cada experiência ter um resultado defensável e escreve um currículo em inglês nativo.

O diferencial não é "IA que escreve currículo". São duas coisas:
1. **O interrogatório que nunca inventa número** ("20% de quê?", "o que é essa empresa?"). Todo número do currículo é algo que a pessoa afirmou e consegue defender na entrevista.
2. **As regras de redação** (STAR, sem hedge, nome próprio explicado, peso do cliente em vez de idade, etc.). Estão em [`regras-de-redacao.md`](regras-de-redacao.md).

## O v0

| # | Decisão | Por quê |
|---|---|---|
| 3 | **Interrogatório → Corpus → currículo geral → currículo por vaga** | O interrogatório é o difícil de copiar; o "por vaga" traz a pessoa de volta |
| 4 | **Web app** | O público não usa Claude Code, e o "antes × depois" é visual |
| 8 | **Toda chamada ao modelo grava tokens e custo** (`chamadas_llm`), por sessão e por etapa | O custo medido é o que define os limites do plano |
| 9 | **"Não sei o número"** → estimativa guiada por âncoras, confirmada pela pessoa, com `~`. Sem número possível → resultado qualitativo concreto, marcado como fraco, usado só para preencher | Regra rígida gera abandono; número opcional devolve o currículo genérico |
| 11 | **Regras:** as universais viram código e prompt, com checagem determinística sempre que der. As específicas de uma pessoa viram campo do Corpus (ex.: cliente confidencial). As discutíveis (senioridade, disponibilidade) viram preferência, ligadas por padrão | No produto ninguém corrige à mão o que escapa |
| 12 | **Interrogatório e interface em PT, saída em EN** (a interface ganha o inglês no redesenho, V22–V23; a entrevista, não)**.** O Corpus aceita as duas línguas | Em inglês o dev simplifica e esconde justamente o detalhe de que o interrogatório precisa |
| 13 | **Stack:** Next.js 16 + TypeScript, Postgres 16, API da Anthropic, **Tectonic em Docker**, `measure-resume` no pipeline. Em produção, uma VPS com Coolify ([`deploy.md`](deploy.md)) | O motor de origem já era TS; os templates Tectonic já estavam ajustados |
| 14 | **O modelo nunca escreve LaTeX.** Ele produz uma **Selection** (JSON validado: o que entra, em que ordem, com que compressão), e um template fixo a renderiza | O currículo não quebra por um comando inventado, e cada linha continua apontando para o registro de onde veio |
| 15 | **Nenhum número sem origem.** Toda Metric tem `origem` e, se estimada, a `ancora`. Todo bullet cita o seu `accomplishment_id` | É a promessa do produto, conferida pelo código antes do PDF |

**LGPD no v0:** consentimento explícito na primeira tela, um botão real de apagar os dados, nenhum dado de pessoa real em post, demo ou material de venda sem um novo consentimento, e nenhum PDF no git.

## Parte 2: a casa, as vagas e as candidaturas

O link da pessoa deixa de ser um fluxo de mão única e vira a **casa** dela: de lá ela retoma a conversa que alimenta o Corpus, cria um currículo para uma vaga ("Achei uma vaga") e acompanha as candidaturas. Os passos são o 14 ao 19.

| # | Decisão | Por quê |
|---|---|---|
| P2–P3 | **O link era a conta**, sem login (substituída pela Q15) | A Sessão já era o contêiner |
| P4, P17 | **A casa é a primeira tela.** Ordem: saudação e Cobertura; "Achei uma vaga" e "Continuar a conversa"; Candidaturas; o currículo geral; "Apagar meus dados". O fim do v0 fica na página do currículo geral | A pessoa volta para fazer uma coisa nova, não para rever o fluxo |
| P5 | **"Achei uma vaga" espera o interrogatório geral** (Cobertura acima de 70% ou um currículo geral pronto) | O currículo por vaga escolhe do Corpus; com o Corpus vazio, ele só repete a vaga |
| P6 | **Retomar** cobre a fila aberta (rascunhos, depois pulados e adiados) e "Contar algo novo" | É o que alimenta o Corpus depois do primeiro currículo |
| P7 | **O currículo geral é uma foto:** "Gerar de novo" sob demanda, aviso "Seu Corpus mudou", versões antigas no histórico | Gerar sozinho gasta sem pedido; a foto deixa a pessoa decidir |
| P8, P24 | **A vaga entra como texto colado** (o link é guardado, nunca buscado). **Uma chamada** lê a vaga: empresa, cargo, língua, requisitos com o que já os cobre, lacunas e até 5 rascunhos relevantes. O código confere todo id | Buscar link é scraping e quebra; uma chamada é metade do custo e da espera |
| P9–P11 | **Checklist das lacunas** ("já usei" / "não usei"). Só "já usei" vira pergunta; os rascunhos trazidos também. O que sai vai para o **Corpus geral**. "Gerar agora" sempre disponível, com o número em aberto | Perguntar só o que falta. E o que a pessoa conta para uma vaga vale para as próximas |
| P25 | **A conversa da vaga é o mesmo motor** (turno, Jev, âncoras), com a fila restrita à vaga | O valor está no interrogatório; um formulário devolve a linha fraca |
| P12, P22 | **Cada versão traz o PDF e o Mapa da vaga** (requisito → a linha que o responde, ou "não coberto"). O crítico monta o mapa e as perguntas de entrevista (guardadas, não mostradas). **"Não coberto" nunca volta para reescrita** | Empurrar o redator para cobrir um requisito é o incentivo para inventar |
| P18 | **Título** = o cargo da vaga sem senioridade, só se o Corpus sustentar; senão, o cargo real. **Summary** mira os pedidos da vaga; o ausente fica ausente | Regras de redação |
| P16 | **O currículo é sempre em inglês**; vaga em português ganha um aviso | |
| P13–P14 | **Candidatura:** Preparando → Enviei (data) → Em entrevista → Proposta → Encerrada (com motivo). Um toque cada. "Enviei" trava a versão enviada | A lista é das vagas, não dos currículos; a versão enviada é a que a entrevista vai citar |
| P15, P21 | **Limites:** vagas por período e 3 gerações por vaga, com o custo por vaga no painel; cada vaga soma um orçamento ao teto de gasto da sessão. "Apagar esta vaga" esvazia a vaga (a linha fica, sem conteúdo) e **não devolve cota** | Apagar não pode zerar o teto |
| P19 | **Um aceite à parte para as vagas**, pedido no primeiro "Achei uma vaga". Quem recusa segue sem vagas e pode aceitar depois | O texto da vaga e o que sai dele é dado novo |
| P20 | **Painel:** a seção "Vagas" por sessão e as etapas das vagas (criadas → com currículo → enviadas → em entrevista → proposta) com o custo por vaga | "Enviei → Em entrevista" é a primeira métrica de resultado do produto |
| P23 | **Rotas de verdade** (`/conversa`, `/curriculo`, `/vagas/nova`, `/vagas/<id>`). Vaga de outra sessão dá 404 | Voltar e recarregar funcionam |
| P26 | **Desenvolvido pela assinatura** (`LLM_BACKEND=assinatura`, só local); rodada contra a API só com o custo à vista. Desde o passo 28 a escolha é na tela de configuração (M3–M4) | |

## Parte 3: o hospedado e o código aberto

Quem quiser paga e usa o hospedado; quem quiser roda na própria máquina, gastando a própria chave. Os passos são o 20 ao 25.

| # | Decisão | Por quê |
|---|---|---|
| Q1 | **Open-core:** código aberto, self-host grátis com a chave do próprio dev; o hospedado é pago | Os termos da Anthropic não deixam uma assinatura pessoal servir um app para outras pessoas. O público não roda Docker; o hospedado continua sendo o produto |
| Q2 | **Tudo aberto**, prompts e regras inclusos | Prompt fechado dá um self-host ruim e vaza pela saída de qualquer jeito. O que se defende é conveniência e calibração contínua |
| Q3, Q7 | **Repo público com um commit inicial**; o histórico anterior não vem. Os passos vêm como roadmap aberto | Os passos são o que um contribuidor com Claude Code sabe seguir |
| Q4–Q5 | **AGPL-3.0, com CLA** ([`CONTRIBUTING.md`](../CONTRIBUTING.md)) | Open-source de verdade; quem hospedar uma cópia modificada abre o código. O CLA guarda o direito de relicenciar |
| Q6 | **Um código só, `MODO=local\|hospedado`.** No `local`: um usuário, sem login, sem consentimento, sem pagamento, sem landing, sem painel | Fork privado diverge; o código da cobrança não esconde nada |
| Q8, Q21 | **Self-host:** Docker oficial com `ANTHROPIC_API_KEY`, e nativo para contribuidor (aceita `LLM_BACKEND=assinatura`; desde o passo 28, a escolha da tela, M3). O guarda da assinatura olha o `MODO`, não o `NODE_ENV`. **O Jev é opcional:** sem `TYPESAFE_API_KEY`, o avaliador roda pelas regras fixas | Tectonic e poppler no Windows são atrito; o README explica por que o Docker não usa a assinatura |
| Q9 | **No hospedado, o app paga a API.** Sem BYOK | Guardar chave de terceiro é alvo; quem tem chave prefere o self-host |
| Q10, Q23 | **O hospedado e o código aberto saem no mesmo dia,** o quanto antes. Ordem: contas → assinatura → privacidade → self-host e código aberto → lançamento. Candidaturas (18) e o painel das vagas (19) vêm depois | "Pague ou rode local" é a história do anúncio. Currículo geral e por vaga já entregam a promessa |
| Q11, Q14 | **Login com GitHub e Google** (sem magic link) e **assinatura recorrente** com renovação e cancelamento | O público é dev; sem e-mail transacional. **Desde 2026-11-23, o e-mail transacional entra só para o aviso da limpeza da rodada grátis (R11)**. A rodada usa este mesmo login; o LinkedIn fica para depois (R2) |
| Q12–Q13 | **Stripe Billing** (Checkout e Customer Portal hospedados), cartão, em BRL | O portal elimina as telas de cobrança |
| Q15 | **A conta substitui o token.** O link `/s/<token>` antigo, no primeiro acesso, pede o login e vincula; depois morre. As rotas vão para trás do login | |
| Q16 | **Paywall antes de começar:** nada sem assinatura. A página de venda mostra um "antes × depois" de uma pessoa inventada (os fixtures) | |
| Q17 | **Um Price só**, preço de beta travado enquanto a assinatura estiver ativa | Um preço, sem lógica de "vagas restantes" |
| Q18 | **Vagas por trimestre**, zerando na renovação; 3 versões por vaga | O custo medido de uma vaga define o limite |
| Q19 | **O painel mostra só métricas** (etapas, custo, turnos, "não sei"). A transcrição só abre com um **opt-in separado**, "pode ler para melhorar o produto" | O currículo de quem paga para mudar de emprego é o dado mais sensível do app |
| Q20 | **Reembolso: os 7 dias do CDC** (art. 49), integral, feito à mão no Stripe. Cancelar no portal mantém o acesso até o fim do período pago. **Apagar a conta cancela a assinatura na hora**, com aviso no botão | É a lei e é o padrão |
| Q22 | **Domínio:** `semsotaque.teamdbsolutions.com` | Checkout, fatura e a tela do OAuth mostram o domínio; trocar depois quebra callback e webhook |
| Q24 | **O fim para quem paga:** ficam a indicação (sem recompensa) e o depoimento (consentimento separado). As colunas do v0 ficam no banco | |
| Q25 | **Termos de uso e política de privacidade redigidos a partir do app real** (Anthropic e TypeSafe como operadores, Stripe, os 7 dias, o opt-in), com revisão de advogado depois do lançamento | Gerador não sabe por onde o dado passa |

## Erros e atritos no uso

Decidido num grilling em 2026-11-05 (passo 26). O que quebra e onde a pessoa empaca ficam no banco e aparecem no painel, sem serviço externo: o dado não sai do servidor.

| # | Decisão | Por quê |
|---|---|---|
| E1 | **O mapa vem antes do código:** só se registra o que responde a uma pergunta da tabela abaixo. Evento novo entra primeiro na tabela | Log sem pergunta vira ruído e dado guardado sem motivo |
| E2 | **Do erro, só a forma, nunca o conteúdo:** a origem, a classe (`erro.name`), um código conhecido (o `motivo` do `ErroLlm`, o `codigo` do `ErroImport`, o status HTTP), a etapa ou a tela e o `digest` do Next. Nunca a mensagem nem o stack. Um campo só entra de propósito (`CAMPOS_PERMITIDOS`, em `src/erros/forma.ts`) | A mensagem do zod e a do modelo trazem texto do currículo e da conversa. O `console.error` continua com a mensagem, para o log do container |
| E3 | **O erro é da sessão e vai com ela:** o `apagarSessao` apaga os erros com um `delete` explícito. Sem sessão (OAuth, Stripe), `sessao_id` nulo | Não vira dado anônimo que sobrevive ao "apagar meus dados" |
| E4 | **90 dias para todo erro.** A limpeza roda sem cron, uma vez por hora por processo, dentro do `registrarErro` | Basta para ver tendência; sem infraestrutura nova |
| E5 | **No `MODO=local`, nada é gravado** e `/api/erros` dá 404 | Quem roda o self-host vê o terminal |
| E6 | **O navegador só grava com sessão:** sem cookie, `/api/erros` responde 204 e descarta; com sessão, até 50 erros por hora. Nenhum IP | A rota não fica aberta para quem não entrou |
| E7 | **O `digest` liga as duas pontas:** o `onRequestError` grava o erro do servidor com ele, e o `error.tsx` manda o mesmo. No navegador, a tela vai em `onde` e o tipo (`janela`, `promessa`, `limite`) em `codigo` | No painel, a tela quebrada aponta para o erro do servidor; no log, o `digest` leva à mensagem |
| E8 | **Consentimento v4** (o v3 com os erros no "O que fica guardado"). Quem aceitou antes não reaceita: uma faixa na casa avisa 7 dias antes, e a partir da data (`ERROS_VALEM_A_PARTIR`) toda sessão grava | Mudança pequena e avisada; reaceite custa uma tela a quem paga |
| E9 | **`turno_ocupado` conta no máximo uma vez a cada 10 s por sessão** | O loop de 409 com reload dispara dezenas de pedidos |

O mapa:

| Evento / dado | Origem | Pergunta que responde |
|---|---|---|
| `erros`, origem `servidor` (`import`, `turno`, `geracao`, `mapa_geracao`, `leitura_vaga`, `oauth`, `stripe`, `checkout`, `cancelar_assinatura`, `requisicao`, e a etapa do modelo para o teto de gasto) | o `registrarErro` nos pontos que tinham `console.error`, e o `onRequestError` | Onde quebra em produção, e com que frequência? Quebra sempre na mesma etapa? |
| `erros`, origem `navegador` (`janela`, `promessa`, `limite`), com a tela e o `digest` | `window` e o `error.tsx` / `global-error.tsx` | Quebra no celular de alguém, e em qual tela? Foi o servidor que derrubou a tela? |
| `tentou_de_novo`, com `onde` (`chat`, `resultado`, `curriculo_da_vaga`, `vaga`) | os quatro botões "Tentar de novo" | O "Tentar de novo" resolve, ou a pessoa fica presa tocando nele? |
| `turno_ocupado` | o 409 de quando um turno já está rodando | O loop de 409 com reload acontece com gente de verdade? |
| `renders.duracao_ms` | o render do PDF | O render fica abaixo de ~10 s em produção? |
| `terminou` com `por: 'teto'`, `chamadas_llm.erro`, a última pergunta sem resposta há 24 h | já existiam | Quantas batem no teto? Que etapa do modelo falha? Onde a pessoa desiste? |

## Exportar e importar o Corpus

Decidido num grilling em 2026-11-08 (passo 27). A pessoa leva o próprio Corpus num arquivo, para outra instância ou para quem ela quiser mostrar.

| # | Decisão | Por quê |
|---|---|---|
| C1 | **A pessoa exporta e importa o próprio Corpus.** Passar o Corpus a outra pessoa é ela exportar e mandar. O painel não exporta | Mantém a Leitura (Q19): ninguém tira o Corpus de uma Sessão sem a dona |
| C2 | **No arquivo:** Affiliations, Accomplishments, Metrics, Linhas Originais, o cabeçalho e o estado de cada registro (`forca`, `pulado`, `adiado`, `periodo_confirmado`). **Fora:** Anotações, transcrição, texto do import, Vagas, gerações. Refs no lugar dos ids | Sem a `forca`, a Cobertura volta a zero e o Avaliador roda de novo. A transcrição é o dado mais sensível e não é fonte de nada; Vagas e gerações se refazem a partir do Corpus |
| C3 | **Só em Corpus vazio**, como uma terceira porta da tela de importar | Substituir deixaria Vagas e Versões apontando para registros apagados; mesclar exige deduplicar |
| C4 | **Um JSON versionado** (`formato: "sem-sotaque/corpus"`, `versao`), validado por zod com as regras do banco; inválido é recusado inteiro | Como a Selection (`SELECTION_VERSION`): uma forma conferida, lida também fora do app |
| C5 | **O arquivo é aceito como está; a procedência fica em `importacoes`** (`formato = 'corpus'`, o arquivo inteiro) | Assinar o arquivo não funciona entre instâncias com chaves diferentes; editar o JSON é o mesmo que mentir na conversa |
| C6 | **Exportar não depende da Assinatura**, e "Apagar meus dados" oferece baixar antes. Importar fica atrás do `temAcesso` | Portabilidade (LGPD, art. 18, V), e "rode local quando quiser" vale para o que a pessoa já contou |
| C7 | **Depois de importar:** consentimento antes, Sessão em `importou`, a conversa retoma a Fila aberta; o cabeçalho do arquivo entra se não houver um | O mesmo caminho do PDF, sem estado novo |
| C8 | **O nome real das confidenciais vai no arquivo**, com um aviso na tela de exportar | Sem ele o Corpus não volta inteiro; omitir criaria um segundo formato |

## A configuração do modelo

Decidido num grilling em 2026-11-09 (passo 28). No `MODO=local`, a pessoa escolhe numa tela por onde o app fala com o modelo, e a assinatura do ChatGPT entra ao lado da do Claude.

| # | Decisão | Por quê |
|---|---|---|
| M1 | **"Assinatura do GPT" é o plano do ChatGPT pelo `codex exec`**, logado no host. Não a API da OpenAI | É a irmã do `claude -p` (passo 12) e entra pelo mesmo `SdkMinimo`. A API da OpenAI mexeria no hospedado, nos preços e no painel |
| M2 | **O mesmo tratamento da assinatura do Claude:** só no `MODO=local` (o hospedado recusa sempre), só no caminho nativo (nunca na imagem Docker), um parágrafo no README com os termos da OpenAI, custo não medido | Os termos da OpenAI são tão cinzentos quanto os da Anthropic para um app local que chama o CLI; a mesma cerca para os dois |
| M3 | **Uma tela de configuração** (`/casa/configuracao`), só no `MODO=local`, com o link no rodapé. Três opções, gravadas no banco: chave da API da Anthropic (a padrão), assinatura do Claude, assinatura do ChatGPT. Vale a partir da próxima chamada, sem reiniciar | Escolher por variável de ambiente pede reiniciar e não se vê; no hospedado o caminho é sempre a API |
| M4 | **O `LLM_BACKEND` sai.** O banco é a única fonte, e o `simular` e o `gerar` leem a mesma escolha | Duas fontes para a mesma escolha deixam alguém ver "assinatura" na tela e gastar a API |
| M5 | **A chave continua no `.env`.** A tela só diz se ela existe; sem ela, a opção fica desabilitada | Um segredo no banco vai para todo `pg_dump`, e a tela não tem login no `MODO=local` |
| M6 | **A tela confere cada assinatura** (`claude auth status`, `codex login status`) ao abrir e ao salvar; o indisponível fica desabilitado com o motivo (no Docker, "não instalado"). **Uma assinatura que cai nunca cai sozinha para a API:** a chamada falha, dizendo o caminho | Cair para a API é gastar sem a pessoa pedir |
| M7 | **O GPT usa o modelo padrão do Codex**, com um campo opcional para fixar outro (`-m`). O `effort` de cada etapa vira o esforço de raciocínio do Codex. As chamadas ficam como `assinatura:codex:<modelo>` | Um id de modelo da OpenAI não se confere aqui como o da Anthropic (skill `claude-api`) |
| M8 | **O Codex roda sem poder agir:** pasta vazia, sandbox somente leitura, nenhuma aprovação, sem shell, sem MCP nem `AGENTS.md`, a resposta forçada pelo `--output-schema`. **Se o CLI instalado não deixar desligar algo disso, a opção fica indisponível** | O `codex exec` é um agente, e o que a pessoa digita entra no prompt; com ferramentas, isso vira instrução com acesso à máquina |
| M9 | **Os prompts não mudam;** a opção sai como "experimental", e as personas do `simular` e o `gerar` rodam pelas duas assinaturas, comparados nas notas | O que protege o currículo (schema, checagens, Crítico) não depende do modelo; bifurcar prompts antes de medir dobra a manutenção |
| M10 | **A configuração é da instância:** "Apagar meus dados" não a apaga, ela não vai no Arquivo do Corpus e não aparece no painel | Ela não guarda nada do que a pessoa contou |

## A rodada grátis

Decidido num grilling em 2026-11-23 (passos 30 a 32). **Em 2026-11-30, a rodada deixou de depender do login com LinkedIn** (R1–R3, R7 e R13 mudaram): o app do LinkedIn exige uma Página de empresa, e o login com GitHub e Google já existe. O LinkedIn virou o passo 33, opcional. Quem chega pela landing testa o produto de verdade antes de pagar: o interrogatório real sobre uma linha da última experiência e, no fim, 1 bullet em inglês, sem número inventado. É uma exceção ao paywall antes de começar (Q16), só para isso.

| # | Decisão | Por quê |
|---|---|---|
| R1 | **A pessoa entra com o GitHub ou o Google e cola a última experiência ou sobe o PDF do perfil.** O app nunca lê um perfil pela URL | Ler pela URL é raspagem, proibida pelos termos do LinkedIn, e traz o dado de alguém sem o consentimento dele. A experiência vem da própria pessoa |
| R2 | **Uma rodada por Conta e por e-mail, só para quem está começando:** a pessoa não aceitou outro consentimento e nunca teve Assinatura. A Conta precisa ter e-mail. Um e-mail que já fez a rodada não faz outra, nem com outro login. O LinkedIn, quando entrar (33), segue a mesma regra | A limpeza (R11) apaga a Conta inteira: quem já usa o app perderia a carreira que contou. O login já existe, e o aviso da limpeza precisa de um e-mail. O e-mail só serve para recusar, nunca para juntar Contas (R3). Outra conta com outro e-mail ainda dá outra rodada, e apagar os dados também libera o e-mail: o que segura o gasto são os tetos (R5, R12) |
| R3 | **A Conta da rodada é a Conta da pessoa:** ela assina ali mesmo, e o que contou fica. Sem ligar contas; a tela de entrada diz "Fez a rodada grátis? Entre com a mesma conta" | A tabela `contas` tem um provedor por Conta; ligar identidades é migração e fluxo de segurança novos. Juntar por e-mail é caminho de tomada de conta |
| R4 | **A Clio escolhe a linha:** a leitura de regras da landing (`teste-de-linha.ts`) ordena as linhas, e o modelo confirma a escolhida | Uma linha só cabe em 1 bullet; a mais fraca é a que mais mostra o produto. As regras poupam uma chamada |
| R5 | **Até 4 perguntas, com o número na tela ("pergunta 2 de até 4"), e um teto em dinheiro por rodada.** Se ela responder tudo antes, a Clio fecha antes | Uma promessa clara de tamanho, e uma rede contra a conversa que embola |
| R6 | **O mesmo modelo do produto pago** (`MODELO_PADRAO`) | A rodada é a amostra do produto; com um modelo pior ela mostra outro produto |
| R7 | **Na tela de interrogatório que o app já tem, num modo "rodada".** A landing é a porta: o campo do topo continua com a leitura de regras e ganha "Fazer a rodada grátis" | Quem assina depois volta à tela onde já esteve; streaming, mensagens, Avaliador e teto já existem |
| R8 | **O bullet sai do pipeline de geração de verdade, recortado para 1 bullet:** o mesmo redator, as checagens de número e o Crítico | As checagens são a promessa "nenhum número inventado"; uma chamada leve sem elas é onde um número inventado escaparia |
| R9 | **A tela final:** o antes e o depois, copiar, "Compartilhar", as outras linhas da experiência marcadas ("ainda esperam a conversa") e o convite para assinar e continuar dali | O que ela contou já está no Corpus dela; as outras linhas já foram coladas e a leitura de regras roda no navegador |
| R10 | **Uma página da rodada, privada até a dona compartilhar,** sempre `noindex`, e ela pode despublicar. Pública, mostra o primeiro nome, o antes e o depois e "Teste a sua linha". **Nunca** a conversa, a origem dos números, a foto ou o sobrenome | Link difícil de adivinhar vaza em print e em prévia de mensagem, e o bullet pode ter um número que a empresa dela não quer público |
| R11 | **Quem aceitou o texto da rodada e nunca assinou tem os dados apagados a partir de 90 dias depois do aceite,** e só 7 dias ou mais depois de um e-mail de aviso, que oferece o Arquivo do Corpus (C6). Se o envio do aviso falhar, a limpeza espera. Quem assina aceita antes o consentimento completo para continuar. A página vai junto. Um consentimento próprio da rodada diz o prazo. **O aviso pede e-mail transacional, que o app não tem (Q11):** a Resend (escolhida em 2026-11-30), um operador novo na política de privacidade | Guardar só o necessário pelo tempo necessário (LGPD, art. 6º); "talvez assine" não sustenta guardar para sempre |
| R12 | **Um teto diário para todas as rodadas juntas.** Quando bate, o botão da landing vira "As rodadas grátis de hoje acabaram" e o Daniel é avisado; o gasto do dia aparece no painel | O teto por rodada não segura um pico nem contas criadas em série |
| R13 | **Três passos, independentes da landing nova (29):** o direito à rodada, o consentimento e a limpeza de 90 dias (30); o modo rodada (31); a página e a porta de entrada nas landings (32). O login com LinkedIn (33) é opcional e não trava nenhum deles. **Só no `MODO=hospedado`** | A rodada não depende da leitura do ATS. No `local` não há login nem pagamento (Q6) |

Os valores dos dois tetos (R5, R12) saem da medição de 3 ou 4 rodadas simuladas na API, no passo 31.

## O nome

Decidido em 2026-11-30, com o lançamento da landing da Clio (passo 29).

| # | Decisão | Por quê |
|---|---|---|
| N1 | **O produto se chama Clio**, como a agente da landing. Antes, "sem-sotaque" | A landing já dizia Clio e o app dizia sem-sotaque: dois nomes para a mesma coisa |
| N2 | **Só muda o que a pessoa lê.** Ficam o domínio, o repositório, o formato do arquivo do Corpus (`sem-sotaque/corpus`) e o que o código usa por dentro | O login, o Stripe, os links e os arquivos já baixados continuam funcionando. O `src/app/nome.test.ts` lista onde o nome antigo pode ficar |
| N3 | **Quem conhecia o nome antigo fica sabendo:** uma faixa na casa até o fim de 2026, uma frase na tela de entrada e "antes chamada sem-sotaque" nos termos e na política | Quem tem conta não pode achar que entrou em outro site, nem que os termos mudaram em outra coisa |

## O redesenho do app

Decidido num grilling em 2026-11-30 (passos 34 a 39). A landing da Clio (29) mudou o visual, e o app logado continuou na cédula cobalto: pareciam dois produtos. Na landing, a pessoa também vê áreas que não encontra no app.

| # | Decisão | Por quê |
|---|---|---|
| V1 | **Visual e navegação novos. Regras de negócio, banco e prompts não mudam** | Os fluxos funcionam. A caixa de e-mail da landing inspira o layout, mas o conteúdo não vira e-mail: na landing, ela é o lugar das recusas |
| V2 | **Menu: Início · Conversa · Vagas · Currículo.** O Início mostra o próximo passo, a Cobertura e as Vagas recentes. Ajusta a P4: ele continua sendo a primeira tela, mas não junta mais tudo | A pessoa volta para fazer uma coisa nova. Com menu, a primeira tela não precisa ter tudo |
| V3 | **Conta:** Corpus, "Pode ler", assinatura, sair, apagar os dados, Termos e Privacidade; no `MODO=local`, a Configuração. Fica no topo. Apagar tem caminho próprio antes do consentimento e sem Assinatura. **"Apagar meus dados" fica na Conta e também no rodapé das telas de quem entrou, com ou sem menu (#47)** | O que é raro sai do caminho, mas apagar continua a poucos toques em toda tela. Os consentimentos já aceitos, os termos e a política dizem "no rodapé de toda tela" |
| V4 | **Vagas aparece antes de liberar** e mostra o que falta (P5). **O que não existe não entra no menu** | Mostra por que vale continuar a conversa. Quem paga não encontra área vazia |
| V5 | **Rotas novas: `/casa/vagas` e `/casa/conta`.** As atuais continuam | Links e recarregar a página não podem quebrar (P23) |
| V6 | **O menu só abre a tela.** Sem pergunta aberta, a Conversa mostra a situação e os botões "Continuar" e "Contar algo novo". Só eles reabrem a conversa. O Currículo também mostra o que falta quando ainda não há um | "Continuar" reabre a fila de assuntos (P6): abrir a tela para olhar não pode mudar nada nem mandar a pessoa para outra sem explicar |
| V7 | **Consentimento e telas sem Assinatura não têm menu** | Não mostrar áreas que ainda não abrem |
| V8 | **Primeiro o celular (360 px):** 4 itens embaixo; no computador, menu à esquerda. **Na conversa, o menu de baixo some**, e há um "Voltar" no topo | O menu não pode disputar espaço com o teclado numa conversa de 20 a 40 minutos |
| V9 | **A conversa não vira chat de balões.** A pergunta atual fica em destaque, com o rosto da Clio. As anteriores ficam compactas, e as respostas, num fundo suave. Cobertura, "Pular esta" e "Terminei" continuam | Uma pergunta por vez. A landing pode resumir a conversa em balões; a tela de trabalho, não |
| V10 | **A Vaga tem duas abas, "Currículo" e "O que a vaga pede",** com o "não coberto" à vista. No celular, o PDF abre no visualizador do aparelho. Sem aba de ATS | São as duas coisas que o app entrega (P12) |
| V11 | **A área Currículo mostra o material, não o documento, como um mapa de metrô com zoom.** **Carreira:** as experiências, da mais recente para a mais antiga (na vertical no celular). **Experiência:** uma linha por história, em ordem de força (`forca`); cada uma mostra o bullet da versão mais recente do currículo geral, ou "Ainda sem bullet", e um título curto em cada ponto. Cor e número são fixos por história. O que não cabe vira "+N", com o que pode entrar ou falta contar primeiro. **História, a Viagem:** 4 paradas (como era, o que você fez, o que mudou, como você sabe), com os pontos dentro delas; parada sem nada contado fica "em obras", e o resto fica em "Mais contexto". "Responder" e "Alterar" abrem a conversa naquele ponto, e a pessoa volta para a mesma história. "Pedir para usar" e "Pedir um bullet" valem para a próxima versão, sem garantia de entrar (uma página). Nada é gerado sozinho (P7). O PDF fica no topo; as versões antigas e o fim da sessão, abaixo. **O "antes e depois" sai do app e fica só na landing.** **Sai em duas entregas (V26):** tudo isto é o desenho completo | Decidido pelo Daniel em 2026-11-30, depois de quatro rodadas de spikes (passo 34): o documento pronto não mostra o que mais existe nem o que dá para melhorar. A Viagem mostra por que um bullet está fraco e leva à pergunta certa |
| V12 | **Fundo claro, com as fontes e os componentes da landing.** Sem tema escuro por enquanto. Saem cobalto, ocre, Caslon, molduras, ondas e carimbos. Contraste AA e alvos de 44 px ou mais | Um produto só |
| V13 | **Verde só para ação e progresso.** Número afirmado: texto escuro, linha cheia. Estimado: fundo amarelo, `~`, linha tracejada. "Não coberto": vermelho. Nada depende só da cor. A landing segue a mesma regra | Verde era ação na landing e "afirmado" no app. A origem do número continua visível |
| V14 | **A Clio aparece parada** nas perguntas, nas esperas, nos estados vazios e no fim. **Nunca** no consentimento, nos pagamentos, nos erros ou ao apagar dados. Sem som | Nos momentos sérios, a personagem tira o peso do que a pessoa decide |
| V15 | **A Clio pergunta e escreve; o Daniel responde pelo produto, pelos dados e pelo suporte.** O resto dos textos só muda onde o visual ou o menu exigirem, e o Daniel aprova antes. Textos de consentimento já aceitos não mudam | A pessoa precisa saber quem responde pelos dados dela |
| V16 | **Entrada, termos, privacidade, erros, link antigo e "dados apagados" também mudam.** O painel só recebe ajustes para continuar legível. O PDF não muda | O PDF é o documento, não a interface |
| V17 | **Protótipo aprovado antes do código,** com o Rodrigo, a 360 e 1300 px, e com os estados difíceis | Mudar um protótipo é barato |
| V18 | **Landing e app usam os mesmos tokens e componentes.** CSS puro, sem biblioteca nova. `DESIGN.md` e `PRODUCT.md` reescritos. O CSS e a landing antigos saem no fim | Dois sistemas voltariam a se separar |
| V19 | **Tudo vai ao ar de uma vez:** as fatias da issue-espinha #17 têm PRs para a branch `spine/17`, e um PR final vai para a `main`. É uma exceção a "um PR por passo, contra a `main`". Correções urgentes vão para a `main` e depois para a `spine/17` | O merge na `main` publica sozinho, e meio app em cada visual seria pior que o de hoje |
| V20 | **O redesenho vem antes da rodada (31 e 32) e das candidaturas (18)** | Para não fazer essas telas duas vezes |
| V21 | **Pronto:** todos os estados conferidos a 360, 390 e 1300 px, com teclado e movimento reduzido; testes de navegação e de que abrir o menu não muda a conversa; o fluxo inteiro com o modelo falso. O Daniel testa no celular antes do merge final | Nenhuma chamada paga é necessária para trocar a interface |
| V22 | **A interface também em inglês. A língua fica num cookie do navegador,** nas mesmas rotas. Um botão PT/EN fica na entrada e na Conta. Quem vem da `/en` começa em inglês; sem escolha, português | Quem vem da landing em inglês não pode cair numa interface em português. O banco não muda; a pessoa escolhe de novo em cada aparelho |
| V23 | **A entrevista continua em português** (ajusta a decisão 12: só a interface ganha o inglês). Em inglês, uma tela diz isso antes de começar. Perguntas, respostas, relatos, textos tirados deles, frases fixas da conversa e e-mails não são traduzidos | Em inglês, o dev simplifica e esconde o detalhe. O prompt e as regras que leem as respostas são feitos para o português, e a landing em inglês já diz que a conversa é em português |
| V24 | **Termos, política e consentimentos também em inglês,** aprovados pelo Daniel e, de preferência, revisados por um advogado. Se houver diferença, vale o português, desde que o advogado confirme essa cláusula. O aceite guarda a versão e a língua no campo que já existe (por exemplo, `v4-en`). As regras que leem a versão passam a entender a língua, sem mudar o que cada texto permite. **Sem as traduções aprovadas, o inglês não vai ao ar** | Ninguém pode aceitar um texto que não lê, e o registro precisa dizer qual texto a pessoa leu |
| V25 | **PT e EN lado a lado no código, como na landing,** e um teste acusa texto sem tradução. O protótipo tem telas em inglês, e o Daniel aprova os textos nas duas línguas | Cada tela nasce nas duas línguas, e os textos mudam de tamanho |
| V26 | **A área Currículo sai em duas entregas.** **Na primeira (passo 38, dentro da V1), o Zoom usa só o que o app já guarda:** carreira → experiência → história, com o bullet atual, o texto da história, os números e a origem deles. Os pontos de uma linha são os números já salvos; cor e número da linha seguem a ordem em que as histórias foram criadas. Sem Viagem, pedidos nem "Responder" em um ponto. **Na segunda (passos 40 e 41, depois do lançamento):** os pontos com título curto, a Viagem, os pedidos e a conversa reaberta em um ponto. A V1 não vale para a segunda | O app ganha o visual novo sem esperar a parte mais arriscada. Separar as histórias em pontos muda o banco, a conversa e a geração, e precisa de medição própria. Era a opção recomendada; em 2026-11-30, o Daniel aprovou o protótipo sem escolher entre ela e lançar tudo junto. **Dá para mudar até o passo 38** |

**Fica de fora:** entrevista em inglês, ATS, pitch, treino, rodada, candidaturas, tema escuro e Clio animada.

## A seção Skills e o resumo

Decidido em 2026-12-03 (passo 42).

| # | Decisão | Por quê |
|---|---|---|
| S1 | **Skills vem de um catálogo fixo no código (`src/geracao/skills.ts`), e cada item cita os Accomplishments que o provam.** Ordem: resumo → Skills → Experience → Education → Projects. **Skills abre com uma linha `Technologies:`** (até ~8, cada uma na stack de uma Affiliation ou num registro), acima de `Practices:`. Até duas linhas de práticas, sem última linha órfã, **as práticas mais fortes (ou o que a vaga pede) primeiro, mesmo que um bullet já mostre** (o recrutador procura a habilidade nas Skills, o bullet a prova, e o ATS conta a palavra nos dois lugares; só não se repete item dentro das Skills); as entradas marcadas "só quando a vaga pede" entram só no currículo de uma Vaga que pede. **O resumo é escrito por último**, com até 100 palavras, sem repetir bullet e sem lista de tecnologias; objetivo só se a pessoa disse um. Na página longa, Projects sai primeiro e Skills cai para uma linha antes de cortar bullet de Experience. Sem hifenização. **O PDF baixado se chama `<empresa>--<pessoa>-<cargo>.pdf` (Vaga) ou `<pessoa>-resume.pdf` (geral)** | Um item que o modelo inventa não tem como ser checado; um catálogo com prova mantém a regra de que nada sai sem registro. O resumo escrito por último só diz o que a página já mostra. O nome do arquivo é o que o recrutador vê no ATS |

## Em aberto

- Edição do Corpus pela pessoa.
- Pix recorrente; magic link.
- O Claude no lugar do Jev no `MODO=local`, se o interrogatório piorar muito sem ele.
- **Página cheia com pouca história.** A regra é "uma página cheia, sempre", mas um júnior pode não ter material para isso sem inventar. O interrogatório tenta extrair mais e, se faltar, o currículo sai com menos preenchimento e isso é registrado. Decidir com os dados.
