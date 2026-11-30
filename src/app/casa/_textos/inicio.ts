// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Lingua } from '@/lingua';
import type { Passo } from '@/sessao/proximo-passo';

interface TextosDoInicio {
  titulo: string;
  agora: string;
  /** Each step's card. Its button says the same wherever it shows. */
  passos: Record<Passo, { titulo: string; texto: string; botao: string }>;
  abertas: (n: number) => string;
  contarNovo: string;
  abrindo: string;
  /** Only until #29: see `AteAConversaParada`. */
  voltarAoAberto: string;
  cobertura: string;
  coberturaDica: string;
  recentes: string;
  verTodas: string;
}

/**
 * The words of Início, from the approved prototype. Not in it, and still to be
 * approved: the résumé step, one thing open, `voltarAoAberto`, and what the
 * buttons say while they work. The notices are not here: they stay in Portuguese (#35).
 */
export const TEXTOS_DO_INICIO: Record<Lingua, TextosDoInicio> = {
  pt: {
    titulo: 'Sua carreira, em inglês',
    agora: 'Próximo passo',
    passos: {
      comecar: {
        titulo: 'Comece pela sua carreira',
        texto:
          'Você manda o currículo que já tem, e a Clio pergunta uma coisa por vez. Leva de 20 a 40 minutos, e dá para parar e voltar quando quiser.',
        botao: 'Começar pela sua carreira',
      },
      continuar: {
        titulo: 'Continuar a conversa',
        texto: 'O seu currículo sai quando a conversa terminar.',
        botao: 'Continuar a conversa',
      },
      curriculo: {
        titulo: 'Falta o seu currículo',
        texto: 'A conversa terminou. Abra o Currículo para ver o que falta para ele sair.',
        botao: 'Ver o currículo',
      },
      vaga: {
        titulo: 'Achou uma vaga?',
        texto: 'Cole o anúncio. O currículo dela sai do que você já contou.',
        botao: 'Achei uma vaga',
      },
    },
    abertas: (n) => (n === 1 ? '1 coisa ainda aberta na conversa.' : `${n} coisas ainda abertas na conversa.`),
    contarNovo: 'Contar algo novo',
    abrindo: 'Abrindo…',
    voltarAoAberto: 'Voltar ao que ficou aberto',
    cobertura: 'Currículo coberto',
    coberturaDica: 'O quanto da sua carreira já tem o que o currículo precisa.',
    recentes: 'Vagas recentes',
    verTodas: 'Ver todas',
  },
  en: {
    titulo: 'Your career, in English',
    agora: 'Next step',
    passos: {
      comecar: {
        titulo: 'Start with your career',
        texto:
          'Send the résumé you already have, and Clio asks one question at a time, in Portuguese. It takes 20 to 40 minutes, and you can stop and come back anytime.',
        botao: 'Start with your career',
      },
      continuar: {
        titulo: 'Continue the interview',
        texto: 'Your résumé comes out when the interview ends.',
        botao: 'Continue the interview',
      },
      curriculo: {
        titulo: 'Your résumé is next',
        texto: 'The interview is over. Open Résumé to see what’s left before it’s ready.',
        botao: 'See the résumé',
      },
      vaga: {
        titulo: 'Found a job?',
        texto: 'Paste the ad. Its résumé comes from what you’ve already told Clio.',
        botao: 'I found a job',
      },
    },
    abertas: (n) => (n === 1 ? '1 thing still open in the interview.' : `${n} things still open in the interview.`),
    contarNovo: 'Add something new',
    abrindo: 'Opening…',
    voltarAoAberto: 'Go back to what’s still open',
    cobertura: 'Résumé coverage',
    coberturaDica: 'How much of your career already has what the résumé needs.',
    recentes: 'Recent jobs',
    verTodas: 'See all',
  },
};
