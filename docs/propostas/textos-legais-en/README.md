# Proposta dos textos legais em inglês

**Só uma proposta (#34). O app não usa nada desta pasta.** Os textos ainda não foram aprovados pelo Daniel nem revisados por um advogado. A decisão de publicá-los é da #35.

| Texto em português | Proposta em inglês |
|---|---|
| `src/conteudo/termos.md` | [`proposta-termos.en.md`](proposta-termos.en.md) |
| `src/conteudo/privacidade.md` | [`proposta-privacidade.en.md`](proposta-privacidade.en.md) |
| `src/conteudo/consentimento-v4.md` | [`proposta-consentimento-v4.en.md`](proposta-consentimento-v4.en.md) |
| `src/conteudo/consentimento-vagas-v2.md` | [`proposta-consentimento-vagas-v2.en.md`](proposta-consentimento-vagas-v2.en.md) |

- [`avisos-e-caixas.md`](avisos-e-caixas.md): os avisos, as caixas e os botões que aparecem junto, nas duas línguas.
- [`lingua-que-vale.md`](lingua-que-vale.md): a frase sobre qual língua vale, **pendente de um advogado**.
- [`aviso-previo.md`](aviso-previo.md): se é preciso avisar antes quem já tem conta, com o texto do aviso.
- [`revisao.md`](revisao.md): **comece por aqui.** Traz o que conferir na tradução, os termos jurídicos, onde o português não parece bater com o app e as decisões pendentes.

## Regras

- A tradução não acrescenta, não retira e não suaviza nada. Quando o português parece errado, o inglês repete o erro, e ele entra em `revisao.md`.
- **Não copie estes arquivos para `src/conteudo` antes da aprovação.** O app lê `consentimento-v4-en.md`, por exemplo, e a #27 pode usar a presença do arquivo como sinal de que ele está disponível. Por isso, as propostas têm outros nomes.
- `src/conteudo/propostas-em-ingles.test.ts` confere que:
  - cada proposta tem os mesmos blocos, números, nomes e contatos que o texto em português;
  - o código, os scripts e os arquivos públicos não citam as propostas nem têm uma frase longa igual às delas (um trecho curto ou alterado pode passar);
  - os textos em português não mudaram.
- O teste não sabe se a tradução é fiel. Isso precisa da revisão de uma pessoa.
- Se os termos ou a política mudarem com a aprovação do Daniel, atualize a proposta e o hash no teste. Um consentimento já aceito nunca muda.
- **Na aprovação (#35):** crie os arquivos novos em `src/conteudo`, tire do teste o bloco "the proposals are not in the app" e aponte a comparação para os arquivos aprovados. Os hashes dos consentimentos ficam. Os dos termos e da política só servem enquanto a tradução é uma proposta: decida se ainda são úteis.
