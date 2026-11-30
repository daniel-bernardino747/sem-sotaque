# 31: O modo rodada

## Objetivo

A rodada grátis de verdade (`docs/decisoes.md`, "A rodada grátis"): a pessoa que entrou com o GitHub ou o Google cola a última experiência ou sobe o PDF do perfil, a Clio escolhe a linha que mais ganha com a conversa, faz até 4 perguntas na tela de interrogatório que o app já tem e entrega 1 bullet em inglês, saído do pipeline de geração, sem número inventado.

## Ler antes

- `docs/decisoes.md`: "A rodada grátis" (R4–R9, R12), Q16, e a decisão 14 (o modelo nunca escreve LaTeX)
- `docs/steps/30-fundacao-da-rodada.md` e as notas dele
- `CONTEXT.md`: Corpus, Accomplishment, Metric, Âncora, Linha Original, Assunto, Avaliador, Cobertura, Crítico
- `src/interrogatorio/turno.ts` (o teto, `encerrarInterrogatorio`), `prompt.md`, `falas.ts`
- `src/geracao/pipeline.ts`, `rascunho.ts`, `checagens.ts`
- `src/import/index.ts` e `src/app/casa/_telas/importar.tsx`
- `src/app/_landing/teste-de-linha.ts` (a leitura de regras que ordena as linhas)
- `src/llm/precos.ts` e a skill `claude-api`

## Decisões (grilling de 2026-11-23)

1. **Entrada** (R1): colar o texto da última experiência ou subir o PDF do perfil do LinkedIn, pelo import que já existe, guardando só a última Affiliation.
2. **A linha** (R4): a leitura de regras ordena as linhas da experiência; o modelo confirma a escolhida no primeiro turno, sem chamada só para isso.
3. **O tamanho** (R5): até 4 perguntas, "pergunta N de até 4" na tela, e um teto em dinheiro por rodada. Se a pessoa responder tudo antes, a Clio fecha antes.
4. **O modelo** (R6): `MODELO_PADRAO`, o mesmo do produto pago.
5. **A tela** (R7): a de interrogatório, num modo "rodada", sem uma segunda interface de conversa.
6. **O bullet** (R8): o pipeline de geração recortado para 1 bullet, com o redator, as checagens de número e o Crítico. Sem PDF.
7. **O fim** (R9): o antes e o depois, copiar, as outras linhas da experiência com as marcas da leitura de regras ("ainda esperam a conversa") e o convite para assinar e continuar dali. O "Compartilhar" chega no passo 32.
8. **O teto diário** (R12): quando o gasto do dia de todas as rodadas bate o teto, nenhuma rodada nova começa (as que já começaram terminam), a porta mostra "As rodadas grátis de hoje acabaram" e o Daniel é avisado. O gasto do dia aparece no painel.

## Fazer

1. **A medição antes dos tetos:** 3 ou 4 rodadas simuladas na API (uma persona inventada de `scripts/personas.ts` por rodada), com o custo de cada uma. **É chamada paga: diga o custo estimado ao Daniel e espere o sim antes de rodar.** Os valores dos tetos vêm daí, numa configuração (não no código), e ficam nas notas.
2. **O modo rodada no interrogatório:** o Assunto preso a uma linha, o limite de 4 perguntas, o contador na tela, o teto da rodada. Teste primeiro (`tdd`), com o cliente do modelo falso, como o `turno.test.ts`.
3. **O pipeline recortado:** gerar 1 bullet a partir da conquista da rodada, com as mesmas checagens e o Crítico. Teste com um fixture inventado.
4. **O teto diário:** a soma do dia em `chamadas_llm` das Sessões em rodada, a recusa de rodada nova e o aviso. Teste.
5. **A tela final** (R9), no `DESIGN.md`.

## Fora do escopo

A página pública e a porta de entrada nas landings (32). Mais de 1 bullet. PDF. Vaga.

## Pronto quando

- [ ] Uma rodada com o modelo falso vai da experiência colada ao bullet, com no máximo 4 perguntas (teste).
- [ ] Um número do bullet sem origem na conversa é recusado pelas checagens (teste).
- [ ] O teto da rodada e o teto diário encerram e recusam como decidido (teste).
- [ ] Uma Conta que já fez a rodada não começa outra (teste).
- [ ] A medição está nas notas, com o custo de cada rodada simulada e os tetos escolhidos.
- [ ] `npm run typecheck` e `npm test` passam.

## Notas de implementação

## Achados
