# Proposta dos textos legais em inglês

**Só uma proposta (#34). O app não usa nada desta pasta.** Os textos ainda não foram aprovados pelo Daniel nem revisados por um advogado. A decisão de publicá-los é da #35. A lista de revisão fica com o Daniel, fora deste repositório.

| Texto em português | Proposta em inglês |
|---|---|
| `src/conteudo/termos.md` | [`proposta-termos.en.md`](proposta-termos.en.md) |
| `src/conteudo/privacidade.md` | [`proposta-privacidade.en.md`](proposta-privacidade.en.md) |
| `src/conteudo/consentimento-v4.md` | [`proposta-consentimento-v4.en.md`](proposta-consentimento-v4.en.md) |
| `src/conteudo/consentimento-vagas-v2.md` | [`proposta-consentimento-vagas-v2.en.md`](proposta-consentimento-vagas-v2.en.md) |

Os avisos, as caixas e os botões que aparecem junto estão em [`avisos-e-caixas.md`](avisos-e-caixas.md).

## Regras

- A tradução não acrescenta, não retira e não suaviza nada.
- **Não copie estes arquivos para `src/conteudo` antes da aprovação.** O app lê `consentimento-v4-en.md`, por exemplo, e a #27 pode usar a presença do arquivo como sinal de que ele está disponível. Por isso, as propostas têm outros nomes.
- `src/conteudo/propostas-em-ingles.test.ts` confere que cada proposta tem os mesmos blocos, números, nomes e contatos do português, que o app não usa as propostas e que os textos em português não mudaram. **Ele não sabe se a tradução é fiel:** isso precisa da revisão de uma pessoa.
- Se os termos ou a política mudarem com a aprovação do Daniel, atualize a proposta e o hash no teste. Um consentimento já aceito nunca muda.
- **Na aprovação (#35):** crie os arquivos novos em `src/conteudo`, tire do teste o bloco "the proposals are not in the app" e aponte a comparação para os arquivos aprovados. Os hashes dos consentimentos ficam. Decida se os dos termos e da política ainda são úteis.
