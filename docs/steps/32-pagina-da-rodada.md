# 32: A página da rodada e a porta de entrada

## Objetivo

O resultado da rodada grátis ganha uma página que a dona pode compartilhar, e a landing ganha a porta para a rodada (`docs/decisoes.md`, "A rodada grátis"). A porta entra na landing que estiver no ar e na landing nova (29), quando ela for.

## Ler antes

- `docs/decisoes.md`: "A rodada grátis" (R7, R9, R10, R12)
- `docs/steps/30-fundacao-da-rodada.md` e `31-modo-rodada.md`, com as notas
- `src/app/_landing/busca.tsx` e `teste-de-linha.ts`: o campo do topo da landing nova
- A página de venda no ar (passo 25) e `src/app/page.tsx`
- `DESIGN.md`

## Decisões (grilling de 2026-11-23)

1. **A página existe a partir do bullet, privada** (R10): só a dona a vê, até clicar em "Compartilhar". Ela pode despublicar.
2. **Pública, ela mostra** o primeiro nome, a linha de antes, o bullet de depois e "Teste a sua linha", que leva à landing. **Nunca** a conversa, a origem dos números, a foto ou o sobrenome.
3. **Sempre `noindex`**, publicada ou não. O endereço não leva o nome da pessoa.
4. **Antes de publicar,** a dona vê a prévia exata do que vai aparecer.
5. **A porta** (R7): o painel do campo do topo, depois da leitura de regras, ganha "Fazer a rodada grátis", que leva à entrada com GitHub ou Google. Na página de venda no ar, o mesmo botão onde fizer sentido. Quando o teto diário bate (R12), a porta mostra "As rodadas grátis de hoje acabaram".
6. **A limpeza de 90 dias leva a página junto** (R11).

## Fazer

1. **A página:** a rota pública, a coluna de publicada ou não, o `noindex` (metadata e cabeçalho `X-Robots-Tag`), a prévia e o botão de despublicar. Teste primeiro (`tdd`): privada dá 404 para quem não é a dona, publicada mostra só os campos permitidos, despublicada volta a 404.
2. **A porta** nas duas landings, e o estado de teto diário. Teste do markup, como o `pagina-de-venda.test.ts`.
3. **O painel:** quantas páginas foram publicadas e quantas visitas o "Teste a sua linha" trouxe (sem dado de pessoa).

## Fora do escopo

Imagem de prévia social (Open Graph com o bullet): decidir depois, porque põe o bullet em cache de terceiros. Índice de páginas públicas.

## Pronto quando

- [ ] Privada, a página só abre para a dona; publicada, mostra só o primeiro nome, o antes, o depois e o convite; despublicada, some (teste).
- [ ] A página tem `noindex` em todos os estados (teste).
- [ ] A porta aparece nas duas landings, e com o teto diário batido mostra o aviso (teste).
- [ ] A limpeza de 90 dias apaga a página (teste).
- [ ] `npm run typecheck` e `npm test` passam.

## Notas de implementação

## Achados
