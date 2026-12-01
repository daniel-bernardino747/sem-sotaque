# Clio

> A Clio se chamava **sem-sotaque**. O endereço do site e o nome deste repositório continuam os mesmos.

> **In English:** Clio (formerly sem-sotaque), at [semsotaque.teamdbsolutions.com](https://semsotaque.teamdbsolutions.com/en), is a tool that interviews a Brazilian developer about their career, in Portuguese, without inventing a single number, and writes a one-page résumé in English for international jobs, in general and per job posting. Use the hosted version (paid) or run it on your own machine with your own Anthropic API key: `cp .env.example .env`, fill `ANTHROPIC_API_KEY`, `docker compose -f docker-compose.local.yml up`, open `localhost:3000`. The model never writes LaTeX: it picks a JSON Selection from what you said, and a fixed template renders the PDF.

**[semsotaque.teamdbsolutions.com](https://semsotaque.teamdbsolutions.com)**

[![A página da Clio: "Todo e-mail diz não. Nenhum diz por quê."](docs/imagens/capa.jpg)](https://semsotaque.teamdbsolutions.com)

A Clio conversa com você em português sobre o que você fez no trabalho, pergunta o que um recrutador de fora vai querer saber e escreve um currículo de uma página, em inglês, para vaga internacional. Ela não inventa número: toda métrica tem origem (você disse, ou estimou com uma âncora), e todo bullet aponta para o que você contou.

## O mesmo trabalho, com o número que faltava

O Rodrigo é a persona inventada dos testes. O "antes" é do currículo dele; o "depois" saiu da conversa e da geração reais, sem edição.

![Antes e depois: "Implementei a idempotência na API de cobranças" vira "Ended ~30 support tickets a month about duplicate charges"](docs/imagens/antes-e-depois.jpg)

Quando você não sabe o número, a pergunta muda até chegar numa âncora, e o número sai com `~`. Na entrevista, você sabe de onde veio cada um.

![A pergunta pela âncora: "eram mais perto de 5 chamados ou de 50?"](docs/imagens/quanto.jpg)

## Como funciona

1. **Você manda** o currículo que já tem, em PDF ou colado do LinkedIn.
2. **Ela pergunta**, uma pergunta por vez: o que é essa empresa, melhorou quanto, comparado com quê.
3. **Sai** um currículo de uma página em inglês. Na área Currículo, um mapa vai da sua carreira a cada história: a linha que saiu no currículo, o que você contou, os números com a origem deles e o que estava no currículo antigo. Para cada vaga, você cola o anúncio e sai uma versão feita para ela. Se a vaga pede algo que nada do que você contou mostra, o currículo da vaga diz "não coberto": a linha não é inventada.

![Uma história no mapa da área Currículo, com dados inventados: a linha do currículo, o que a pessoa contou e cada resultado com a origem, "você afirmou" ou "estimado com você"](docs/imagens/historia.jpg)

O seu Corpus (tudo o que você contou) é seu: dá para baixar o arquivo e levá-lo para a versão local, ou apagar tudo.

## Pague ou rode local

- **Hospedado, em [semsotaque.teamdbsolutions.com](https://semsotaque.teamdbsolutions.com):** você assina e usa no navegador, sem instalar nada. O modelo roda na conta da Clio.
  - **R$ 99 por trimestre**, o preço do beta, travado enquanto a assinatura estiver ativa.
  - 15 vagas por trimestre, cada uma com até 3 versões.
  - Cancela quando quiser; o acesso vai até o fim do trimestre pago.
  - 7 dias para desistir, com o dinheiro de volta.
  - Entra com o GitHub ou o Google, sem senha.
- **Local:** o mesmo código, de graça, na sua máquina, só para você. O modelo roda na **sua** chave da API da Anthropic, e o gasto é seu (a conversa e o currículo geral ficam perto de US$ 1,15 por sessão, medido nas simulações).

[![Quanto custa: R$ 99 por trimestre, 15 vagas por trimestre, 7 dias para desistir](docs/imagens/preco.jpg)](https://semsotaque.teamdbsolutions.com/entrar)

O código é um só. O que muda é a variável `MODO`: o `local` é para um usuário só, sem login, sem pagamento, sem landing e sem o painel `/admin`. No `local` também não há tela de consentimento (quem preenche o `.env` já escolheu por onde o dado passa) nem limite de vagas; o teto de gasto por sessão continua valendo (`TETO_SESSAO_USD`).

## Rodar local com Docker (o caminho oficial)

Precisa do Docker e de uma chave da API da Anthropic ([console.anthropic.com](https://console.anthropic.com)).

```sh
cp .env.example .env
# edite o .env e preencha ANTHROPIC_API_KEY
docker compose -f docker-compose.local.yml up
```

A primeira subida constrói a imagem (uns minutos: ela aquece o cache do Tectonic, o que gera o PDF). As migrações do banco rodam sozinhas a cada subida. Depois, abra `http://localhost:3000`: ele vai direto para a sua página, sem login. O banco fica no volume `db-local`; `docker compose -f docker-compose.local.yml down -v` apaga tudo.

**E a assinatura do Claude (Pro/Max)?** Não pelo Docker. A política da Anthropic diz que quem constrói um produto usa chave da API e que terceiros não podem oferecer o login do Claude.ai nem os limites da assinatura no próprio app; ela também diz que você pode usar o Claude Code, sem modificação, com a sua própria assinatura. Um app local, só seu, que chama o `claude -p` cai entre as duas frases, e nenhum texto da Anthropic trata desse caso ([legal-and-compliance](https://code.claude.com/docs/en/legal-and-compliance), [Agent SDK](https://code.claude.com/docs/en/agent-sdk/overview), lidos em 2026-11-03). Por isso o Docker usa só a chave. O caminho nativo, abaixo, aceita a assinatura para quem quiser assumir essa leitura.

**E a assinatura do ChatGPT?** A mesma coisa, pelo [Codex CLI](https://learn.chatgpt.com/docs/non-interactive-mode) (`codex exec`). Os termos da OpenAI proíbem usar os serviços "de forma automática ou programática", e o próprio Codex já faz pedidos assim; nenhum texto da OpenAI trata de um app local, só seu, que chama o CLI sem modificação ([termos de serviço](https://openai.com/policies/service-terms/), [discussão no repo do Codex](https://github.com/openai/codex/discussions/8338), lidos em 2026-11-09). Fica só no caminho nativo, como a do Claude, e é experimental: os textos foram afinados para o Claude.

## Rodar nativo (para quem vai contribuir)

Precisa de:

- Node 24 (`.nvmrc`)
- Postgres 16 (o `docker compose up -d db` sobe um em `localhost:5432`)
- [Tectonic](https://tectonic-typesetting.github.io) 0.16.9, a mesma versão do `Dockerfile`: outra versão pode mudar a quebra de linha, e as regras de página são medidas por linha
- Python 3 com `pypdf`, e o `pdftotext` (poppler), para medir o PDF

```sh
npm ci
cp .env.example .env              # preencha ANTHROPIC_API_KEY
docker compose up -d db
npm run db:migrate
MODO=local npm run dev           # e abra http://localhost:3000
```

**No Windows,** o `next dev` com Turbopack (o padrão) funciona (conferido em 2026-12-01). Antes, ele quebrava ao baixar as fontes do Google, que agora ficam no repositório, em `src/fontes/`. No Linux, foi conferido em 2026-11-05, dentro da imagem.

**Pela assinatura, em vez da chave:** na Conta, abra a Configuração (só no `MODO=local`) e escolha por onde o app fala com o modelo: a chave da API da Anthropic (o padrão), a assinatura do Claude ou a do ChatGPT. A escolha fica no banco e vale da próxima pergunta em diante. A tela confere cada caminho nesta máquina e desliga, com o motivo, o que não está pronto:

- **Claude:** o [Claude Code](https://code.claude.com) instalado e logado com a conta do Claude.ai (`claude auth status`). O app chama o `claude -p` sem modificação.
- **ChatGPT:** o [Codex CLI](https://learn.chatgpt.com/docs/non-interactive-mode) instalado e logado com a conta do ChatGPT (`codex login status`). O app chama o `codex exec` sem poder rodar nada: sandbox somente leitura, sem shell, sem a sua configuração do Codex (e com ela os MCP), sem `AGENTS.md`, sem a sua chave da OpenAI no ambiente. O modelo é o padrão do seu Codex, a não ser que você fixe outro na tela.

As chamadas pelas assinaturas aparecem com "custo não medido", e uma assinatura que cai nunca passa sozinha para a chave da API. Leia os parágrafos sobre a política acima antes: o uso é seu, sob os termos da Anthropic e da OpenAI. No hospedado a tela não existe e o caminho é sempre a API.

`npm test` roda os testes (os que precisam de Tectonic, do Python ou do banco pulam se faltar), e `npm run typecheck` confere os tipos. Os comandos todos estão no `CLAUDE.md`.

## Variáveis

| Variável | Para quê |
|---|---|
| `ANTHROPIC_API_KEY` | A chave da API. Obrigatória no Docker e no hospedado; no nativo, só se a Configuração usar a chave |
| `MODO` | `local` ou `hospedado` (vazio é `hospedado`). O `docker-compose.local.yml` já põe `local` |
| `TYPESAFE_API_KEY` | O Jev, o classificador do avaliador. Opcional (abaixo) |
| `DATABASE_URL` | O Postgres. No Docker, o compose já define |
| `APP_URL` | O endereço que vai nos links. Vazio: `http://localhost:3000` |
| `TETO_SESSAO_USD` | O teto de gasto por sessão, em dólar. Vazio: US$ 3 |
| `ADMIN_TOKEN` | Só no hospedado: a senha do painel `/admin` |
| `CONTATO_WHATSAPP` | Só no hospedado: o número que "Chamar o Daniel no WhatsApp" abre, quando acabam as versões de uma vaga. Vazio: o botão manda e-mail |

## Sem o Jev

O avaliador decide, a cada resposta, se o assunto já rendeu o bastante ou se vale mais uma pergunta. Com a `TYPESAFE_API_KEY`, quem decide é o Jev, um classificador da [TypeSafe](https://typesafe.ai) que custa frações de centavo por sessão. Sem ela, o avaliador segue regras fixas: muda de assunto quando um número entra ou quando você pula, adia quando você diz que não sabe e, no resto, continua até o limite de perguntas por registro. A conversa funciona e vai até o PDF. O que já foi medido sem o Jev, e a comparação com ele que ainda falta, estão em `docs/steps/23-self-host.md`.

## O modelo nunca escreve LaTeX

O modelo lê o que você contou e devolve uma Selection: um JSON validado com o que entra no currículo, em que ordem e com que compressão. Um template fixo, compilado pelo Tectonic, transforma a Selection em PDF, e um script mede o resultado contra as regras de página. Assim o currículo não quebra por um comando LaTeX inventado, e cada linha continua apontando para o registro de onde veio.

## Onde está o resto

- `docs/steps/`: os passos de implementação, um por sessão
- `docs/regras-de-redacao.md`: as regras do currículo e como cada uma é garantida
- `CONTEXT.md`: o vocabulário
- `docs/decisoes.md`: as decisões técnicas e o porquê de cada uma
- `docs/deploy.md`: como o hospedado sobe
- `CONTRIBUTING.md`: como contribuir, o CLA e o fluxo de passos
- `LICENSE`: AGPL-3.0
- `src/fontes/`: as fontes, cada uma com a sua licença (SIL Open Font License 1.1) e a sua origem
