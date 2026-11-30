# 41: A Viagem, os pedidos e a conversa no ponto

## Objetivo

A segunda entrega da área Currículo (V11, V26) na tela: a Viagem de cada história, os pedidos para a próxima versão e a conversa reaberta em um ponto.

## Ler antes

- `docs/decisoes.md`: "O redesenho do app" (V6, V11, V13–V15, V22–V26), P6, P7 e P18
- As notas dos passos 34, 37, 38 e 40, e o protótipo em `prototipos/redesenho/`, na branch `spike/area-curriculo`
- `src/avaliador/index.ts` (`escolherAssunto`, `retomar`, `contarAlgoNovo`) e `src/interrogatorio/turno.ts`
- `src/geracao/pipeline.ts`, `rascunho.ts`, `checagens.ts` e os prompts da geração, com a skill `claude-api`

## Antes de programar: decidir com o Daniel

1. **Até quando vale um pedido** que ficou de fora, como a pessoa fica sabendo e se ele vale só para o currículo geral.
2. **O que acontece no limite de gasto da sessão,** quando a pessoa quer responder ou alterar um ponto.

## Fazer

1. **A Viagem:** as 4 paradas, "Em obras", "Mais contexto", a situação e a origem de cada ponto, e os nomes dos pontos na experiência, com o "+N". Como no protótipo aprovado, nas duas línguas.
2. **Reabrir a conversa em um ponto,** mesmo em uma história pronta. O resultado atual fica até a pessoa confirmar outro; a Cobertura não cai e as Vagas não travam. Só o toque em "Responder" ou "Alterar" abre a conversa: abrir a tela não chama o modelo (V6). Ao voltar, a pessoa continua na mesma história. Teste primeiro (`tdd`), com o modelo falso.
3. **Os pedidos:** guardar, tirar e levar para a geração. Um pedido **nunca** passa por cima das regras de uma página, um bullet por história e origem dos números, e a tela diz que ele pode ficar de fora. Teste primeiro, com o modelo falso.
4. **A medição da geração com pedidos,** com pessoas inventadas: compare a qualidade e o custo com e sem pedidos. **É chamada paga: diga o custo estimado ao Daniel e espere o sim antes de rodar.**

## Fora do escopo

Pedir material no currículo de uma vaga. Edição direta na tela, sem a conversa. Rota da vaga, mapa e embarque como telas próprias.

## Pronto quando

- [ ] As decisões acima têm o sim do Daniel e estão nas notas.
- [ ] A Viagem mostra cada ponto uma vez só e separa "em obras" de "ainda não avaliada" (teste).
- [ ] Reabrir um ponto pronto não apaga o resultado, não baixa a Cobertura e não trava as Vagas (teste).
- [ ] Um pedido chega à geração, e um pedido que fura uma regra fica de fora (teste).
- [ ] Abrir as telas não chama o modelo nem grava nada (teste).
- [ ] A medição com e sem pedidos, com o custo, está nas notas, e o Daniel aprovou o resultado.
- [ ] Cada tela e cada estado conferidos a 360, 390 e 1300 px, em português e em inglês, com teclado e movimento reduzido. O Daniel testou no celular.
- [ ] `npm run typecheck`, `npm test` e `npm run build` passam.

## Notas de implementação

## Achados
