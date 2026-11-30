// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Lingua } from '@/lingua';

interface TextosDaConversa {
  titulo: string;
  cobertura: string;
  suaResposta: string;
  enviar: string;
  pular: string;
  terminei: string;
  oferta: { parar: string; pararNaRetomada: string; pendentes: string };
  erro: string;
  /** `MODO=local`: around the link to the configuration. */
  erroLocal: { antes: string; link: string; depois: string };
  tentar: string;
  verCurriculo: string;
  voltarParaAPagina: string;
  voltarParaAVaga: string;
  fim: {
    ficaram: (n: number) => string;
    ficaramTexto: string;
    tudoFechado: string;
    terminar: string;
    terminarMesmo: string;
    terminando: string;
    seguir: string;
  };
  /** Once it ended, with nothing asked (V6). */
  parada: {
    titulo: string;
    texto: (abertas: number) => string;
    continuar: string;
    contarNovo: string;
    /** On either button, once pressed. */
    abrindo: string;
    /** Until the first résumé, which comes before anything else is asked. */
    falta: { titulo: string; texto: string; ir: string };
  };
}

/** Said in the conversation, so never translated. */
export const CONTINUANDO = 'Continuando de onde paramos';

/**
 * The conversation's controls, and the screen once it ended. What is said in it stays in Portuguese
 * (V23): questions, answers, fixed phrases and pending subjects.
 */
export const TEXTOS_DA_CONVERSA: Record<Lingua, TextosDaConversa> = {
  pt: {
    titulo: 'Conversa',
    cobertura: 'Currículo coberto',
    suaResposta: 'Sua resposta',
    enviar: 'Enviar',
    pular: 'Pular esta',
    terminei: 'Terminei',
    oferta: {
      parar: 'Parar e gerar meu currículo',
      pararNaRetomada: 'Parar e voltar para a minha página',
      pendentes: 'Ou volte a um destes, que ficaram pendentes:',
    },
    erro: 'Não consegui continuar agora.',
    erroLocal: { antes: 'Se o modelo está numa assinatura, confira se ela continua logada em ', link: 'Configuração', depois: '.' },
    tentar: 'Tentar de novo',
    verCurriculo: 'Ver meu currículo',
    voltarParaAPagina: 'Voltar para a minha página',
    voltarParaAVaga: 'Voltar para a vaga',
    fim: {
      ficaram: (n) => (n === 1 ? 'Ficou 1 coisa aberta.' : `Ficaram ${n} coisas abertas.`),
      ficaramTexto: 'O que ficou aberto não entra no currículo com número. Dá para terminar mesmo assim.',
      tudoFechado: 'Tudo fechado. Gerar o currículo?',
      terminar: 'Terminar',
      terminarMesmo: 'Terminar mesmo assim',
      terminando: 'Terminando…',
      seguir: 'Continuar respondendo',
    },
    parada: {
      titulo: 'Nenhuma pergunta esperando',
      texto: (n) => {
        if (n === 0) return 'A conversa terminou, sem nada em aberto. Você pode contar algo novo.';
        if (n === 1) return 'A conversa terminou, com 1 coisa ainda aberta. Você pode voltar a ela ou contar algo novo.';
        return `A conversa terminou, com ${n} coisas ainda abertas. Você pode voltar a elas ou contar algo novo.`;
      },
      continuar: 'Continuar a conversa',
      contarNovo: 'Contar algo novo',
      abrindo: 'Abrindo…',
      falta: {
        titulo: 'Falta gerar o seu currículo',
        texto: 'A conversa terminou. Quando o primeiro currículo ficar pronto, você pode voltar aqui para continuar ou contar algo novo.',
        ir: 'Ir para o currículo',
      },
    },
  },
  en: {
    titulo: 'Interview',
    cobertura: 'Résumé coverage',
    suaResposta: 'Your answer, in Portuguese',
    enviar: 'Send',
    pular: 'Skip this one',
    terminei: 'I’m done',
    oferta: {
      parar: 'Stop and write my résumé',
      pararNaRetomada: 'Stop and go back to my page',
      pendentes: 'Or go back to one of these, still pending:',
    },
    erro: 'I couldn’t continue right now.',
    erroLocal: { antes: 'If the model runs on a subscription, check that it’s still signed in under ', link: 'Settings', depois: '.' },
    tentar: 'Try again',
    verCurriculo: 'See my résumé',
    voltarParaAPagina: 'Back to my page',
    voltarParaAVaga: 'Back to the job',
    fim: {
      ficaram: (n) => (n === 1 ? '1 thing is still open.' : `${n} things are still open.`),
      ficaramTexto: 'What’s open goes on the résumé without a number. You can still finish.',
      tudoFechado: 'Nothing left open. Write the résumé?',
      terminar: 'Finish',
      terminarMesmo: 'Finish anyway',
      terminando: 'Finishing…',
      seguir: 'Keep answering',
    },
    parada: {
      titulo: 'No question waiting',
      texto: (n) => {
        if (n === 0) return 'The interview ended with nothing still open. You can add something new.';
        if (n === 1) return 'The interview ended with 1 thing still open. You can go back to it or add something new.';
        return `The interview ended with ${n} things still open. You can go back to them or add something new.`;
      },
      continuar: 'Continue the interview',
      contarNovo: 'Add something new',
      abrindo: 'Opening…',
      falta: {
        titulo: 'Your résumé comes next',
        texto: 'The interview ended. Once your first résumé is ready, you can come back here to continue or add something new.',
        ir: 'Go to the résumé',
      },
    },
  },
};
