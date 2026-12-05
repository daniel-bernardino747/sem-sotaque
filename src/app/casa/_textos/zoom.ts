// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Ponto } from '@/curriculo/zoom';
import type { Lingua } from '@/lingua';

interface TextosDoZoom {
  onde: string;
  carreira: string;
  suaCarreira: string;
  toque: string;
  semExperiencias: string;
  formacao: string;
  outras: string;
  hoje: string;
  previsto: (ano: number) => string;
  pulada: string;
  bullets: (n: number) => string;
  vocePulou: string;
  semHistorias: string;
  semBullet: string;
  semResultado: string;
  /** Before the saved numbers no bullet of the story says (V27). */
  foraDoBullet: string;
  /** Before a story's name, for a screen reader: the link shows only its number. */
  historia: (n: number) => string;
  /** Under the "+N", which a screen reader hears as `maisLido`. */
  mais: string;
  maisLido: (n: number) => string;
  origem: Record<Ponto['origem'], string>;
  contou: string;
  resultados: string;
  original: string;
  semOriginal: string;
  conversa: string;
}

/**
 * The words around the map. What is on it is the person's, and never
 * translated (V23): names, statements, results and original lines.
 */
export const TEXTOS_DO_ZOOM: Record<Lingua, TextosDoZoom> = {
  pt: {
    onde: 'Onde você está',
    carreira: 'Carreira',
    suaCarreira: 'Sua carreira',
    toque: 'Toque numa experiência para chegar mais perto.',
    semExperiencias: 'Ainda não há experiências aqui.',
    formacao: 'Formação e cursos',
    outras: 'Outras histórias',
    hoje: 'hoje',
    previsto: (ano) => `previsão: ${ano}`,
    pulada: 'pulada',
    bullets: (n) => `${n} ${n === 1 ? 'bullet' : 'bullets'}`,
    vocePulou: 'Você pulou esta experiência. Ela ainda não tem histórias.',
    semHistorias: 'Ainda não há histórias aqui.',
    semBullet: 'Ainda sem bullet',
    semResultado: 'Ainda sem resultado',
    foraDoBullet: 'Fora do bullet:',
    historia: (n) => `História ${n}: `,
    mais: 'mais',
    maisLido: (n) => `mais ${n} ${n === 1 ? 'resultado' : 'resultados'} na história`,
    origem: { afirmado: 'você afirmou', estimado: 'estimado com você', qualitativo: 'resultado sem número' },
    contou: 'O que você contou',
    resultados: 'Resultados',
    original: 'No currículo que você enviou',
    semOriginal: 'Nenhuma linha ligada a esta história.',
    conversa: 'Ir para a Conversa',
  },
  en: {
    onde: 'Where you are',
    carreira: 'Career',
    suaCarreira: 'Your career',
    toque: 'Tap an experience to get closer.',
    semExperiencias: 'There are no experiences here yet.',
    formacao: 'Education and courses',
    outras: 'Other stories',
    hoje: 'today',
    previsto: (ano) => `expected ${ano}`,
    pulada: 'skipped',
    bullets: (n) => `${n} ${n === 1 ? 'bullet' : 'bullets'}`,
    vocePulou: 'You skipped this experience. It has no stories yet.',
    semHistorias: 'There are no stories here yet.',
    semBullet: 'No bullet yet',
    semResultado: 'No result yet',
    foraDoBullet: 'Not in the bullet:',
    historia: (n) => `Story ${n}: `,
    mais: 'more',
    maisLido: (n) => `${n} more ${n === 1 ? 'result' : 'results'} in the story`,
    origem: { afirmado: 'you stated it', estimado: 'estimated with you', qualitativo: 'result without a number' },
    contou: 'What you told me',
    resultados: 'Results',
    original: 'In the résumé you sent',
    semOriginal: 'No line is linked to this story.',
    conversa: 'Go to the interview',
  },
};
