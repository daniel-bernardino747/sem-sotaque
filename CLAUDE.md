# sem-sotaque

Uma ferramenta para dev brasileiro aplicar para vaga internacional: um interrogatório em português que nunca inventa número, e um currículo em inglês. Código aberto (AGPL-3.0). O porquê está em `docs/decisoes.md`, o vocabulário em `CONTEXT.md` e as regras de redação em `docs/regras-de-redacao.md`. Como contribuir: `CONTRIBUTING.md`.

## Como trabalhar aqui

A implementação é feita **um passo por janela**. Ao abrir uma sessão:

1. Leia `docs/steps/README.md` e pegue o primeiro passo `pendente` cujas dependências estejam `feito`. Se a issue ou quem pediu o trabalho disse qual passo fazer, faça esse.
2. Leia o arquivo do passo inteiro, mais o que ele manda ler antes.
3. Faça **só** o que o passo pede. O que aparecer fora do escopo vai para "Achados" no fim do arquivo do passo.
4. Feche quando todos os itens de "Pronto quando" passarem. Marque `feito` no `docs/steps/README.md` e escreva em "Notas de implementação", no arquivo do passo, o que a próxima janela precisa saber (decisões, desvios, comandos).
5. Um PR por passo, contra a `main`.

## Regras

- **Dado de pessoa real nunca vai para o git:** nem PDF, nem transcrição, nem dump de banco. Fixtures de teste usam pessoas inventadas.
- **O modelo nunca escreve LaTeX.** Ele produz uma Selection JSON, e o template fixo renderiza (`docs/decisoes.md`, decisão 14).
- **Nenhum número sem origem.** Toda Metric tem `origem` e, se estimada, a `ancora`. Todo bullet cita o seu `accomplishment_id`.
- **IDs de modelo e preços:** carregue a skill `claude-api` antes de escolher um modelo ou de escrever a tabela de custo. Nunca de memória.
- **Chamada paga ao modelo** (`simular`, `gerar`, o teste de integração do import): diga o custo estimado antes de rodar. No dia a dia, escolha a assinatura do Claude na Configuração do `MODO=local`.
- **Next.js 16:** confira a documentação da versão instalada antes de usar uma API do framework. Ela mudou em relação ao que o treino conhece.
- Interrogatório em **português**; currículo em **inglês**. A interface tem os textos em português e em inglês, lado a lado, e o inglês continua desligado (`INGLES`, abaixo).
- **Visual:** o app e a landing usam `src/app/_visual/` (`DESIGN.md`). O `globals.css` é do painel, mas as regras dele em elementos sem classe alcançam todas as telas: **no app, todo botão precisa de uma classe.**

## Comandos

- `npm run dev` / `npm run build` / `npm start`: o app Next.js
- `docker compose up -d db` + `MODO=local npm run dev` (com `docker compose stop app`: o container ocupa a 3000 e usa a API), e na Conta, em "Configuração", a assinatura do Claude (`claude -p`, logado no host) ou a do ChatGPT (`codex exec`, experimental): o app local sem gastar API (passo 28). A escolha fica no banco e vale também para `simular` e `gerar`. Só no `MODO=local` (no `hospedado`, padrão, a tela dá 404 e o caminho é sempre a API), e as chamadas ficam com "custo não medido" no painel
- `docker compose -f docker-compose.local.yml up`: o self-host (`MODO=local`, migrações na subida), só pela `ANTHROPIC_API_KEY` do `.env`. No `local`, a casa abre em `localhost:3000` sem login; landing, `/entrar` e o OAuth vão para `/casa`, e `/admin` dá 404. Atenção: `MODO=local` no dev também desliga o login
- `INGLES=ligado` antes de `npm run dev` (ou de `npm start`): abre a trava do inglês da interface (V24), e o botão PT/EN aparece na entrada e na Conta. Qualquer outro valor, ou nenhum, a deixa fechada: o app fica em português e não grava o cookie da língua. Nos testes, `vi.stubEnv('INGLES', 'ligado')`. **Em produção, só a aprovação dos textos legais em inglês (#35) liga a trava.** Cada área que já tem as duas línguas guarda os textos, PT e EN lado a lado, num arquivo da pasta `_textos/` dela, e `src/lingua/textos.test.ts` confere o que está nessas pastas
- `npm test`: vitest. Os testes que compilam PDF pulam se faltar Tectonic, Python com `pypdf` ou `pdftotext`; os do banco pulam se não houver Postgres (`docker compose up -d db`). Cada worktree usa o seu próprio banco, criado e migrado sozinho: `sem_sotaque_test_<pasta>_<hash do caminho>`. Testes que precisam de um banco só deles (como a migração e o painel) usam `sem_sotaque_test_<hash>_<sufixo>`, também por worktree, e o apagam no fim. `TEST_DATABASE_URL`, se definida, vale no lugar dele, e o nome do banco precisa ter a palavra `test` (`x_test`, nunca `sem_sotaque`): sem ela, a suíte nem começa
  - Para apagar os bancos de worktrees que não existem mais, liste cada um com a sua pasta: `docker exec $(docker ps -q --filter publish=5432) psql -U sem_sotaque -c "select datname, shobj_description(oid, 'pg_database') as pasta from pg_database where datname like 'sem_sotaque_test_%'"`. Se a pasta não existe mais: `docker exec $(docker ps -q --filter publish=5432) dropdb -U sem_sotaque <nome>`. Sem pasta, foi escolhido à mão (`TEST_DATABASE_URL`) ou a criação parou no meio: confira antes. O antigo `sem_sotaque_test`, que todas as worktrees usavam, só pode ser apagado quando nenhuma branch anterior a esta mudança o usar
- `npm run typecheck`: `tsc --noEmit`
- `npm run db:migrate`: aplica as migrações de `drizzle/` em `DATABASE_URL` (lê o `.env` se existir). Em dev: `DATABASE_URL=postgres://sem_sotaque:sem_sotaque@localhost:5432/sem_sotaque`
- `npm run token:new -- "<apelido>" --origem "<grupo>" [--indicado-por <token>]`: cria um Tester e imprime o link `APP_URL/s/<token>` (lê o `.env`; sem `APP_URL`, usa `localhost:3000`)
- `npm run db:generate`: gera uma migração SQL nova em `drizzle/` a partir do diff de `src/db/schema.ts`. Revise o SQL e commite junto
- `ANTHROPIC_API_KEY=... npx vitest run src/import/import.integration.test.ts`: o import contra o modelo de verdade (gasta: uma extração por fixture, mais o PDF). Sem a chave, o `npm test` pula esse arquivo
- `npm run simular -- <sabe-os-numeros|nao-sei|uma-palavra> [--turnos N] [--sem-jev]`: uma persona inventada (`scripts/personas.ts`) contra o interrogatório real, no banco de dev; transcrição, checagens e custo em `storage/simulacoes/` (gasta ~US$ 1 por persona)
- `npm run limpar-rodadas -- [--simular]`: a limpeza da rodada grátis (passo 30), no banco de `DATABASE_URL`. **Sem `--simular`, manda e-mails de verdade e apaga Contas de vez**
- `npm run gerar -- <persona> [--sessao <id>] [--de-novo]`: a geração real (seleção, checagens, crítico, reescritas, PDF) na última sessão simulada da persona, no banco de dev; PDF e relatório em `storage/geracoes/` (gasta ~US$ 0,10–0,40 por persona)
- `npx tsx scripts/pdf-de-fixture.ts src/llm/__fixtures__/<x>.txt`: gera o PDF de um fixture inventado com o Tectonic, para o teste "PDF = texto"
- `npm run render:fixture [-- --out x.pdf]`: renderiza a Selection de exemplo e imprime tempo, tamanho e a medida em JSON
- `python scripts/measure-resume.py <selection.json> <resume.pdf> [--json]`: mede um PDF contra as regras de página
- `docker compose build app`: a imagem que vai para produção (aquece o cache do Tectonic no build, ~2 min)
- `docker compose run --rm app npm run render:fixture`: o render dentro do container
- `docker compose up`: app em `localhost:3000` e Postgres 16 em `localhost:5432`
