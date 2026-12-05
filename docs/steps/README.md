# Passos do v0

Um passo por janela. Cada arquivo é autossuficiente: objetivo, o que ler antes, o que fazer, o que fica fora, "pronto quando" verificável e, ao terminar, as notas para a próxima janela.

| # | Passo | Depende de | Status |
|---|---|---|---|
| 01 | [Fundação: app, render e Docker](01-fundacao.md) | — | feito |
| 02 | [Banco: schema do Corpus e do log](02-banco.md) | 01 | feito |
| 03 | [Acesso: token, consentimento, apagar](03-acesso.md) | 02 | feito |
| 04 | [Import do currículo e cliente LLM](04-import.md) | 02 | feito |
| 05 | [Interrogatório](05-interrogatorio.md) | 03, 04 | feito |
| 06 | [Geração: Selection, checagens, crítico, PDF](06-geracao.md) | 05 | feito |
| 07 | [Fim da sessão: fundador, indicação, depoimento](07-fim.md) | 06 | feito |
| 08 | [Painel do Daniel](08-painel.md) | 05 | feito |
| 09 | [Deploy e ensaio geral](09-deploy.md) | 06, 07, 08 | em andamento |
| 10 | [Avaliador e assunto por vez](10-avaliador.md) | 05, 06, 08 | feito |
| 11 | [Menos chamadas por sessão](11-custo-por-sessao.md) | 10 | feito (com pendência) |
| 12 | [Backend LLM pela assinatura (só local)](12-backend-assinatura.md) | 04 | feito |
| 13 | [A cédula cobalto em todo o sistema](13-cedula-no-sistema.md) | — | feito |

**Parte 2: a casa, as vagas e as candidaturas** (grilling de 2026-10-26/27; decisões em [`decisoes.md`](../decisoes.md#parte-2-a-casa-as-vagas-e-as-candidaturas)). Nada dela sobe para produção antes de o 09 fechar.

| # | Passo | Depende de | Status |
|---|---|---|---|
| 14 | [A casa da pessoa e as rotas](14-casa-e-rotas.md) | 13 | feito |
| 15 | [A vaga entra](15-vaga-entra.md) | 14 | feito |
| 16 | [A conversa da vaga](16-conversa-da-vaga.md) | 15 | feito |
| 17 | [O currículo da vaga](17-curriculo-da-vaga.md) | 16 | feito |
| 18 | [Candidaturas](18-candidaturas.md) | 17, 25, 39 | pendente |
| 19 | [O painel das vagas](19-painel-das-vagas.md) | 18 | pendente |

**Parte 3: o beta pago e o código aberto** (grilling de 2026-10-28; decisões em [`decisoes.md`](../decisoes.md#parte-3-o-hospedado-e-o-código-aberto)). Vem antes do 18 e do 19. O 26 entra antes do ensaio do 09 e do 25, o 27 antes do 25 (grilling de 2026-11-08; decisões em [`decisoes.md`](../decisoes.md#exportar-e-importar-o-corpus)), e o 09 fecha antes do 25. O 28 (grilling de 2026-11-09; decisões em [`decisoes.md`](../decisoes.md#a-configuração-do-modelo)) não bloqueia o 25: o hospedado não muda.

| # | Passo | Depende de | Status |
|---|---|---|---|
| 20 | [Contas](20-contas.md) | 17 | feito |
| 21 | [Assinatura](21-assinatura.md) | 20 | feito |
| 22 | [Privacidade, termos e o fim para quem paga](22-privacidade.md) | 21 | feito |
| 23 | [Self-host (`MODO=local`)](23-self-host.md) | 20 | feito (com pendência) |
| 24 | [O código aberto](24-codigo-aberto.md) | 22, 23 | feito |
| 25 | [Lançamento do beta](25-lancamento.md) | 09, 21, 22, 24, 26, 27 | em andamento |
| 26 | [Erros e atritos no uso](26-erros-e-atritos.md) | 22 | em andamento |
| 27 | [Exportar e importar o Corpus](27-exportar-importar-corpus.md) | 22, 23 | feito |
| 28 | [A configuração do modelo](28-configuracao-do-modelo.md) | 12, 23 | em andamento |
| 29 | [A landing da Clio](29-landing-da-clio.md) | 25 | feito |
| 30 | [A fundação da rodada: o direito, o consentimento e a limpeza de 90 dias](30-fundacao-da-rodada.md) | 20, 27 | em andamento |
| 31 | [O modo rodada](31-modo-rodada.md) | 30, 39 | pendente |
| 32 | [A página da rodada e a porta de entrada](32-pagina-da-rodada.md) | 31 | pendente |
| 33 | [Login com LinkedIn](33-login-linkedin.md) (opcional) | 30 | adiado |

**O redesenho do app** (grilling de 2026-11-30; decisões V1–V26 em [`decisoes.md`](../decisoes.md#o-redesenho-do-app)). Vem antes de 18, 31 e 32. Os passos 35 a 39 estão divididos nas sub-issues da [#17](https://github.com/daniel-bernardino747/sem-sotaque/issues/17): **faça a sub-issue, não o passo inteiro.** Os PRs vão para a branch `spine/17`, e só o PR final vai para a `main` (V19).

| # | Passo | Depende de | Status |
|---|---|---|---|
| 34 | [O protótipo do app](34-prototipo-do-app.md) | 29 | feito |
| 35 | [A base: tokens, menu, Conta e as duas línguas](35-base-do-redesenho.md) | 34 | em andamento |
| 36 | [Início e Vagas](36-inicio-e-vagas.md) | 35 | em andamento |
| 37 | [Da entrada à conversa](37-entrada-e-conversa.md) | 35 | em andamento |
| 38 | [A vaga, o currículo e o fim](38-vaga-e-curriculo.md) | 36, 37 | em andamento |
| 39 | [As outras telas, a limpeza e o lançamento](39-lancamento-do-redesenho.md) | 38 | em andamento |

**A segunda entrega da área Currículo** (V26). Vem depois do lançamento do redesenho e fora da V1, com um PR por passo, contra a `main`. A ordem entre ela, a rodada (31) e as candidaturas (18) ainda está em aberto.

| # | Passo | Depende de | Status |
|---|---|---|---|
| 40 | [Os pontos da história](40-pontos-da-historia.md) | 39 | pendente |
| 41 | [A Viagem, os pedidos e a conversa no ponto](41-viagem-e-pedidos.md) | 40 | pendente |

**A experiência como no currículo** (V27 em [`decisoes.md`](../decisoes.md#o-redesenho-do-app)). Um PR, contra a `main`.

| # | Passo | Depende de | Status |
|---|---|---|---|
| 43 | [A experiência como no currículo](43-experiencia-como-no-curriculo.md) | 38 | em andamento |

**Paralelo possível:** 03 ∥ 04 (depois do 02) e 08 ∥ 06/07 (depois do 05). Na Parte 3: 23 ∥ 21/22 (depois do 20), e o 09 a qualquer momento. Janelas paralelas devem trabalhar em worktrees ou branches separados e não editar o mesmo arquivo de schema ao mesmo tempo. Se um passo precisar de coluna nova, ele cria uma migração própria.

Status: `pendente` → `em andamento` → `feito`.
