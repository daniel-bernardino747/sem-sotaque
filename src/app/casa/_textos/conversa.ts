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
}

/** Said in the conversation, so never translated. */
export const CONTINUANDO = 'Continuando de onde paramos';

/**
 * The conversation's controls only. What is said in it stays in Portuguese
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
  },
};
