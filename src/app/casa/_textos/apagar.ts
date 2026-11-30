// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Lingua } from '@/app/_landing/lingua';

interface TextosDeApagar {
  apagar: string;
  titulo: string;
  some: string;
  someComConta: string;
  assinatura: string;
  semVolta: string;
  /** The sentence that offers the file first, around its link. */
  baixar: { antes: string; link: string; depois: string };
  erro: string;
  apagando: string;
  confirmar: string;
  cancelar: string;
}

/**
 * The words of "Apagar meus dados". The Portuguese is what the app already
 * said, not the prototype's shorter version: the confirmation does not change
 * (#20). Only `pt` shows until #21.
 */
export const TEXTOS_DE_APAGAR: Record<Lingua, TextosDeApagar> = {
  pt: {
    apagar: 'Apagar meus dados',
    titulo: 'Apagar tudo?',
    some: 'O seu currículo, as respostas e o currículo gerado somem para sempre.',
    someComConta: 'O seu currículo, as respostas e o currículo gerado somem para sempre, e a sua conta sai junto.',
    assinatura:
      'A assinatura é cancelada na hora, e o resto do trimestre não volta: o reembolso só vale nos 7 dias depois de assinar.',
    semVolta: 'Não dá para desfazer.',
    baixar: {
      antes: 'Antes, se quiser, ',
      link: 'baixe o seu Corpus',
      depois: ': com o arquivo, você traz tudo de volta aqui ou numa instância sua.',
    },
    erro: 'Não deu para cancelar a assinatura, então nada foi apagado. Tente de novo.',
    apagando: 'Apagando…',
    confirmar: 'Sim, apagar tudo',
    cancelar: 'Cancelar',
  },
  en: {
    apagar: 'Delete my data',
    titulo: 'Delete everything?',
    some: 'Your résumé, your answers and the generated résumé are gone for good.',
    someComConta: 'Your résumé, your answers and the generated résumé are gone for good, and your account goes with them.',
    assinatura:
      'Your subscription is canceled right away, and the rest of the quarter isn’t refunded: refunds are only for the 7 days after you subscribe.',
    semVolta: 'This can’t be undone.',
    baixar: {
      antes: 'If you want, first ',
      link: 'download your Corpus',
      depois: ': with the file, you can bring everything back, here or to an instance of your own.',
    },
    erro: 'The subscription couldn’t be canceled, so nothing was deleted. Try again.',
    apagando: 'Deleting…',
    confirmar: 'Yes, delete everything',
    cancelar: 'Cancel',
  },
};
