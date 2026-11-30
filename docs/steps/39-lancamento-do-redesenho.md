# 39: As outras telas, a limpeza e o lançamento

## Objetivo

Fechar o redesenho e publicar tudo de uma vez.

## Ler antes

- `docs/decisoes.md`: "O redesenho do app" (V1–V26)
- `docs/steps/34-prototipo-do-app.md`, com o protótipo aprovado e as notas
- As notas dos passos 35 a 38
- `src/app/_documento.tsx`, os termos, a política e os consentimentos em `src/conteudo/`
- `src/app/error.tsx`, `global-error.tsx`, `not-found.tsx`, `apagado/`, `casa/configuracao/`, `casa/exportar/` e `admin/`
- `DESIGN.md`, `PRODUCT.md` e `docs/deploy.md`

## Fazer

1. **As telas que faltam** (V16). O painel só recebe o necessário para continuar legível.
2. **Os textos legais em inglês** (V24): termos, política, consentimentos (o geral e o das vagas) e os avisos que aparecem junto. **Escreva a proposta nas notas e espere o sim do Daniel**, de preferência depois de um advogado, inclusive sobre qual língua vale. Arquivo novo para cada língua; os textos em português já aceitos não mudam. Confira se é preciso avisar antes quem já tem conta, como a política promete. O texto em inglês da rodada fica para o passo 31.
3. **A limpeza** (V18): CSS, fontes, componentes, imagens e landing antigos que ninguém mais usa, com uma busca que prove isso. `DESIGN.md` e `PRODUCT.md` reescritos. Conferir também o README, o `CONTEXT.md` e o `docs/deploy.md`.
4. **A conferência final** (V21): o fluxo inteiro com o modelo falso, nas duas línguas e no `MODO=local`; todos os estados nas três larguras; e o Daniel no celular dele, num ambiente que não seja o de produção.
5. **O lançamento** (V19): atualizar a `spine/17` com a `main` e repetir a conferência. Abrir o PR final **e esperar o sim do Daniel para o merge, porque ele publica sozinho**. Depois do deploy, conferir as páginas públicas, o login e os redirecionamentos, e anotar como voltar atrás.

## Fora do escopo

As áreas novas. Chamadas pagas ao modelo.

## Pronto quando

- [ ] Nenhuma tela usa o visual antigo, e a busca pelos tokens e componentes antigos não encontra uso.
- [ ] Os textos legais em inglês têm o sim do Daniel, e cada aceite guarda a versão na língua mostrada (teste).
- [ ] O fluxo inteiro passa nas duas línguas e no `MODO=local`, sem chamada paga.
- [ ] O Daniel testou no celular e aprovou o merge.
- [ ] `npm run typecheck`, `npm test` e `npm run build` passam, e o site no ar foi conferido.

## Notas de implementação

## Achados
