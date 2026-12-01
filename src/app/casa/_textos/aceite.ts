// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Lingua } from '@/lingua';

interface TextosDoAceite {
  /** When the server could not tell which text an answer was for. */
  deNovo: string;
  /** One sentence, in pieces around its two links. */
  resto: { antes: string; termos: string; entre: string; privacidade: string };
  aceito: string;
  podeLer: string;
  podeLerDica: string;
  comecar: { titulo: string; abertura: string; linguas: string; oQueEsperar: string[]; botao: string; enviando: string };
  completo: { titulo: string; abertura: string; botao: string; enviando: string };
  reaceite: { titulo: string; textoInteiro: string; sim: string; nao: string };
}

/**
 * The words around a consent text, always in that text's language: nobody
 * accepts in one language what is written in another. So the English shows
 * only once a text in English is approved, and is approved with it (#35). The
 * Portuguese boxes are what people already accepted.
 */
export const TEXTOS_DO_ACEITE: Record<Lingua, TextosDoAceite> = {
  pt: {
    deNovo: 'Não deu para confirmar qual texto você viu, então a sua resposta não foi guardada. Leia o texto abaixo e responda de novo.',
    resto: { antes: 'O resto está nos ', termos: 'termos de uso', entre: ' e na ', privacidade: 'política de privacidade' },
    aceito: 'Li e concordo com o que está escrito acima.',
    podeLer: 'Pode ler para melhorar o produto.',
    podeLerDica:
      'O Daniel lê a conversa, os currículos e as vagas para achar onde a ferramenta erra. Opcional, e dá para desligar na sua página quando quiser.',
    comecar: {
      titulo: 'Antes de começar',
      abertura:
        'Eu sou o Daniel, dev como você, e respondo pela Clio e pelos seus dados. A Clio vai te perguntar sobre o que você fez, até cada linha ter um resultado que você defende numa entrevista.',
      linguas: 'A conversa é em português, e o currículo sai em inglês, em PDF.',
      oQueEsperar: ['De 20 a 40 min', 'Pode parar e voltar quando quiser', 'Nenhum número inventado'],
      botao: 'Começar',
      enviando: 'Começando…',
    },
    completo: {
      titulo: 'Antes de continuar',
      abertura:
        'Na rodada grátis, você aceitou um texto só para ela. Agora que você assinou, vale o texto do produto inteiro. A sua escolha sobre a leitura continua a mesma, e dá para mudar na sua página.',
      botao: 'Continuar',
      enviando: 'Continuando…',
    },
    reaceite: {
      titulo: 'Uma mudança antes de continuar',
      textoInteiro: 'O texto completo, como fica agora:',
      sim: 'Aceito, continuar',
      nao: 'Não aceito, continuar sem isso',
    },
  },
  en: {
    deNovo: 'We couldn’t confirm which text you saw, so your answer wasn’t saved. Read the text below and answer again.',
    resto: { antes: 'The rest is in the ', termos: 'terms of use', entre: ' and the ', privacidade: 'privacy policy' },
    aceito: 'I have read and agree to the text above.',
    podeLer: 'Allow reading to improve the product.',
    podeLerDica:
      'Daniel reads the interview, the résumés and the jobs to find where the tool goes wrong. Optional, and you can turn it off on your page whenever you want.',
    comecar: {
      titulo: 'Before you start',
      abertura:
        'I’m Daniel, a developer like you. I’m responsible for Clio and for your data. Clio will ask about what you’ve done until every line has a result you can defend in an interview.',
      linguas: 'The interview is in Portuguese, and the résumé comes out in English, as a PDF.',
      oQueEsperar: ['20 to 40 min', 'You can stop and come back whenever you want', 'No made-up numbers'],
      botao: 'Start',
      enviando: 'Starting…',
    },
    completo: {
      titulo: 'Before you continue',
      abertura:
        'In the free round, you accepted a text just for it. Now that you’ve subscribed, the text for the whole product applies. Your choice about reading stays the same, and you can change it on your page.',
      botao: 'Continue',
      enviando: 'Continuing…',
    },
    reaceite: {
      titulo: 'One change before you continue',
      textoInteiro: 'The full text, as it is now:',
      sim: 'I accept, continue',
      nao: 'I don’t accept, continue without it',
    },
  },
};
