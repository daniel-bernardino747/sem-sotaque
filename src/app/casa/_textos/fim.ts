// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Lingua } from '@/lingua';
import { MAX_INDICACOES, type ErroDoFim } from '@/sessao/fechamento';

interface TextosDoFim {
  titulo: string;
  texto: string;
  indicar: {
    titulo: string;
    texto: string;
    pessoa: (n: number) => string;
    nome: string;
    contato: string;
    mais: string;
    enviar: string;
    guardando: string;
    anotado: string;
  };
  opiniao: {
    titulo: string;
    depoimento: string;
    comentario: string;
    enviar: string;
    enviando: string;
    recebido: string;
  };
  /** What is wrong, by its `tipo`. `nome` is who the contact is missing for. */
  erros: Record<ErroDoFim['tipo'], (nome: string) => string>;
}

/**
 * The testimonial's consent: its own box, and the same words as ever. In
 * Portuguese whatever the language, until its English is approved (#35).
 */
export const CAIXA_DO_DEPOIMENTO = 'Pode usar meu depoimento com meu nome para divulgar.';
export const SEM_A_CAIXA = 'Sem marcar, o que você escreveu fica só comigo.';

/** The end of the session. The Portuguese is the app's, unchanged. */
export const TEXTOS_DO_FIM: Record<Lingua, TextosDoFim> = {
  pt: {
    titulo: 'Antes de ir',
    texto: 'Tudo aqui é opcional. O seu PDF continua aí em cima, preencha você ou não.',
    indicar: {
      titulo: 'Conhece outro dev que está tentando vaga lá fora?',
      texto: 'Me passe o contato e eu conto da Clio para essa pessoa, dizendo que foi você que indicou.',
      pessoa: (n) => `Pessoa ${n}`,
      nome: 'Nome',
      contato: 'WhatsApp ou LinkedIn',
      mais: '+ mais uma pessoa',
      enviar: 'Indicar',
      guardando: 'Guardando…',
      anotado: 'Anotado, obrigado! Se lembrar de mais alguém, é só mandar de novo.',
    },
    opiniao: {
      titulo: 'Sua opinião',
      depoimento: 'O que achou? (opcional)',
      comentario: 'Algo deu errado ou ficou estranho? (opcional)',
      enviar: 'Enviar',
      enviando: 'Enviando…',
      recebido: 'Recebido. Obrigado!',
    },
    erros: {
      sem_nome: () => 'Falta o nome de quem você indicou.',
      sem_contato: (nome) => `Falta o WhatsApp ou o LinkedIn de ${nome}.`,
      longos: () => 'Nome e contato curtos, por favor.',
      sem_ninguem: () => 'Escreva o nome e o contato de pelo menos uma pessoa.',
      muitos: () => `No máximo ${MAX_INDICACOES} de uma vez.`,
      texto_longo: () => 'Esse texto ficou longo demais. Pode resumir?',
      sem_texto: () => 'Escreva pelo menos uma das duas, ou deixe para lá: é tudo opcional.',
    },
  },
  en: {
    titulo: 'Before you go',
    texto: 'Everything here is optional. Your PDF stays up there, whether you fill this in or not.',
    indicar: {
      titulo: 'Do you know another developer trying for a job abroad?',
      texto: 'Give me their contact and I’ll tell them about Clio, saying you referred them.',
      pessoa: (n) => `Person ${n}`,
      nome: 'Name',
      contato: 'WhatsApp or LinkedIn',
      mais: '+ one more person',
      enviar: 'Refer',
      guardando: 'Saving…',
      anotado: 'Got it, thank you! If you think of anyone else, just send it again.',
    },
    opiniao: {
      titulo: 'Your opinion',
      depoimento: 'What did you think? (optional)',
      comentario: 'Did anything go wrong or feel off? (optional)',
      enviar: 'Send',
      enviando: 'Sending…',
      recebido: 'Received. Thank you!',
    },
    erros: {
      sem_nome: () => 'The name of who you’re referring is missing.',
      sem_contato: (nome) => `The WhatsApp or LinkedIn of ${nome} is missing.`,
      longos: () => 'Keep the name and the contact short, please.',
      sem_ninguem: () => 'Write the name and the contact of at least one person.',
      muitos: () => `${MAX_INDICACOES} at a time at most.`,
      texto_longo: () => 'This text is too long. Can you shorten it?',
      sem_texto: () => 'Write at least one of the two, or leave it: it’s all optional.',
    },
  },
};
