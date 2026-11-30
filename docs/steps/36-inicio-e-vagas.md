# 36: Início e Vagas

## Objetivo

O Início mostra o próximo passo, e Vagas ganha uma página própria.

## Ler antes

- `docs/decisoes.md`: "O redesenho do app" (V1–V26)
- `docs/steps/34-prototipo-do-app.md`, com o protótipo aprovado e as notas
- `src/app/casa/_telas/casa.tsx`, `vistos.tsx`, `vaga-nova.tsx`, `colar-vaga.tsx` e `confirmar-vaga.tsx`
- `src/db/vagas.ts` e as rotas em `src/app/casa/vagas/`

## Fazer

1. **O Início** (V2): o próximo passo certo para cada estado da Sessão, a Cobertura e as Vagas recentes. Teste primeiro qual é o próximo passo em cada estado.
2. **Vagas** (V4, V5), em `/casa/vagas`: a lista, a lista vazia e o que falta para liberar (P5). "Achei uma vaga" continua com o mesmo aceite e as mesmas regras.
3. **A entrada da vaga:** colar, confirmar e os estados de leitura e de erro.

## Fora do escopo

A tela de uma vaga pronta (38). Status das candidaturas (18).

## Pronto quando

- [ ] O Início mostra o próximo passo certo em cada estado (teste).
- [ ] `/casa/vagas` mostra a lista, a lista vazia e o que falta para liberar. Ela só mostra as vagas da própria Conta (teste).
- [ ] Abrir o Início ou Vagas não muda a Sessão (teste).
- [ ] Cada tela e cada estado deste passo conferidos a 360, 390 e 1300 px, em português e em inglês, com teclado e movimento reduzido, sem rolagem horizontal.
- [ ] Os textos novos têm o sim do Daniel nas duas línguas.
- [ ] `npm run typecheck`, `npm test` e `npm run build` passam, e o PR vai para a `spine/17`.

## Notas de implementação

## Achados
