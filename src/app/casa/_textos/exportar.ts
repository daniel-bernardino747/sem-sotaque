// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Lingua } from '@/lingua';

interface TextosDeExportar {
  titulo: string;
  vazio: string;
  texto: string;
  levar: string;
  mostrar: string;
  fora: string;
  /** Shown only when some Affiliation is confidential (C8): the file carries the real name. */
  confidenciais: string;
  baixar: string;
}

/**
 * The words of "Baixar meu Corpus" (step 27). Not in the prototype: the
 * Portuguese is what the app already said, and the English still waits for
 * Daniel's approval. `levar` quotes the heading of the Corpus file in the
 * import, which is still only in Portuguese: its English has to match (#27).
 */
export const TEXTOS_DE_EXPORTAR: Record<Lingua, TextosDeExportar> = {
  pt: {
    titulo: 'Baixar o seu Corpus',
    vazio: 'Você ainda não me contou nada, então não há o que baixar.',
    texto:
      'O seu Corpus é tudo o que você me contou da sua carreira: onde trabalhou e estudou, o que fez e os números, com o cabeçalho do currículo. Ele sai num arquivo .json, que é seu.',
    levar:
      'Para levar a outra instância da Clio, ou trazer de volta: na tela do currículo, escolha “Tenho um arquivo da Clio”. A conversa continua de onde parou.',
    mostrar: 'Para mostrar a alguém, mande o arquivo. Ele também se lê fora do app.',
    fora: 'A conversa, as vagas e os currículos gerados não vão no arquivo.',
    confidenciais: 'O arquivo traz o nome das empresas marcadas como confidenciais. Só mande para quem pode saber.',
    baixar: 'Baixar meu Corpus',
  },
  en: {
    titulo: 'Download your Corpus',
    vazio: 'You haven’t told me anything yet, so there’s nothing to download.',
    texto:
      'Your Corpus is everything you told me about your career: where you worked and studied, what you did and the numbers, with the top of the résumé. It comes in a .json file that’s yours.',
    levar:
      'To take it to another Clio instance, or bring it back: on the résumé upload screen, choose “I have a Clio file”. The interview picks up where it left off.',
    mostrar: 'To show it to someone, send them the file. It can be read outside the app too.',
    fora: 'The interview, the jobs and the generated résumés aren’t in the file.',
    confidenciais: 'The file has the names of the companies marked as confidential. Only send it to people who are allowed to know them.',
    baixar: 'Download my Corpus',
  },
};
