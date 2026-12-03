# 42: A seção Skills e o resumo

## Objetivo

O currículo ganha uma seção Skills, com práticas e conceitos que o Corpus prova, e um resumo curto, escrito por último. A página nunca quebra palavra, e o PDF baixado tem um nome que diz de quem é e para qual vaga.

## Ler antes

- `docs/decisoes.md`: "A seção Skills e o resumo" (S1) e "Regras da geração"
- `src/render/resume.ts` (o formato da Selection), `scripts/measure-resume.py`
- `src/geracao/pipeline.ts`, `rascunho.ts`, `checagens.ts`, `regras.md` e os prompts da geração

## Decisões

- **Catálogo fixo e prova (S1).** Um item de Skills é uma entrada de `src/geracao/skills.ts` e cita os Accomplishments que o provam (`sources`). Fora do catálogo ou sem prova, a checagem recusa. Ferramenta continua na linha de stack; soft skill não entra.
- **Skills pode repetir o que os bullets mostram** (Daniel, 2026-12-03, depois de ver o primeiro PDF: a regra "nada dito duas vezes" tirou as práticas mais fortes e deixou as menores). O recrutador procura a habilidade nas Skills, o bullet a prova, e o ATS conta a palavra nos dois lugares. As práticas mais fortes (ou o que a vaga pede) vêm primeiro, e a seção enche as duas linhas antes de Projects crescer. Só não se repete item dentro das próprias Skills.
- **Skills abre com as tecnologias** (Daniel, 2026-12-03): uma linha `Technologies:` (até ~8: as da vaga que o Corpus mostra, ou as mais usadas) acima de `Practices:` (até duas linhas). É a primeira coisa que o recrutador e o ATS procuram, e antes ela só aparecia na linha de stack, no fim de cada emprego. Cada tecnologia precisa estar na stack de uma Affiliation ou no texto de um registro (checagem `tecnologia_sem_lastro`). A linha de stack de cada emprego continua. Sem tecnologias, Skills é o parágrafo de práticas de antes. Na página longa, Practices encolhe; Technologies fica.
- **Ordem:** resumo → Skills → Experience → Education → Projects.
- **Resumo:** escrito por último, até 100 palavras, sem repetir bullet e sem lista de tecnologias. Objetivo só se a pessoa disse um; o app não guarda objetivo, então hoje nenhum resumo tem.
- **Quando a página passa de uma:** Projects sai primeiro; depois Skills cai para uma linha, antes de cortar qualquer bullet de Experience.
- **Sem hifenização** no template.
- **Nome do PDF:** `<empresa>--<pessoa>-<cargo>.pdf` para uma Vaga, `<pessoa>-resume.pdf` para o geral, em kebab case e sem acento; o cargo sai sem a palavra de senioridade. Sem um dos dados, o nome antigo.

## Fazer

1. O catálogo (`src/geracao/skills.ts`): id, texto em inglês e se é geral ou só quando a vaga pede.
2. Selection v4: a seção Skills `{ title, skills: [{ skill, text, sources }] }`, sem hifenização. A medida conta as linhas de Skills (no máximo 2) e acusa a última linha órfã. Uma Selection v3 já gravada continua sendo lida.
3. O rascunho: Skills fora das seções, ids `s1..`; a reescrita troca, remove e adiciona itens; `montarSelection` põe Skills primeiro.
4. As checagens: fora do catálogo, sem prova, prova que não é Accomplishment, a ordem das seções e o resumo até 100 palavras.
5. As regras e os prompts (geral e de vaga).
6. O nome do PDF nas duas rotas.

## Fora do escopo

Limite de páginas configurável, telefone no cabeçalho, línguas faladas e guardar o objetivo da pessoa. Medir a geração com o modelo de verdade.

## Pronto quando

- [x] Uma Selection v4 com Skills renderiza; uma sem prova ou vazia é recusada (teste).
- [x] As checagens novas acusam o que devem (teste).
- [x] O rascunho põe Skills primeiro e a reescrita mexe nos itens (teste).
- [x] A medida conta as linhas de Skills e a órfã (teste com Tectonic).
- [x] O nome do PDF nas duas rotas (teste).
- [x] `npm run typecheck` e `npm test` passam.
- [ ] Uma geração de verdade, geral e de vaga, com pessoas inventadas. **É chamada paga: diga o custo estimado ao Daniel e espere o sim.**

## Notas de implementação

- `SELECTION_VERSION` foi para 4. Uma Selection gravada é lida sem parse, então as v3 do banco continuam abrindo no painel e no Zoom; um render novo exige v4.
- As seções da Selection viraram uma união. Quem percorre grupos usa `gruposDe(secao)`, que devolve `[]` para Skills, e `temGrupos(secao)`.
- Skills fica fora de `rascunho.sections`. `montarSelection` a põe na posição 0, e as chaves do mapa de linhas dos grupos andam uma seção (`desvio`). Assim, a lógica de índices que já existia não mudou.
- Na reescrita, `adicionar` com id `skills` leva o id do catálogo em `skill` e as refs da prova em `source`, separadas por vírgula.
- `medida.skills` é opcional, para não mudar as medidas já gravadas.
- O catálogo vai aos prompts de seleção e de reescrita num bloco `<skills_catalogue>`.
- Na vaga, a mira do crítico continua só no título e no resumo (o código descarta a mira em outra linha); a redação dos itens de Skills é julgada no passe de regras.

## Achados

- Não testado com o modelo: os prompts mudaram, mas nenhuma geração paga rodou.
- A medida lia o título da seção seguinte só quando ele vinha sozinho na linha. No `pdftotext -layout`, "Experience" pode dividir a linha com o período do primeiro emprego, e aí as Skills pareciam ter 8 linhas. Agora o título termina a seção também com texto à direita.
