// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Lingua } from '@/lingua';

/** A sentence around its link. */
export interface ComLink {
  antes: string;
  link: string;
  depois: string;
}

interface TextosSemAcesso {
  assinar: {
    titulo: string;
    preco: string;
    condicoes: string[];
    botao: string;
    abrindo: string;
    erro: string;
    stripe: string;
    termos: ComLink;
    privacidade: ComLink;
  };
  esperando: { titulo: string; texto: string };
  pendente: { titulo: string; texto: string; gerir: string; abrindo: string };
  baixar: ComLink;
}

/**
 * What the home says without a subscription. The Portuguese is what the app
 * already said: the price and the conditions do not change (#26). Only who
 * refunds and who never sees the card is now said by name: Daniel (#70). The
 * English follows the landing where it has the same words, and still depends
 * on #35. It is not the proposal of #34, which the app does not use.
 */
export const TEXTOS_SEM_ACESSO: Record<Lingua, TextosSemAcesso> = {
  pt: {
    assinar: {
      titulo: 'Assinar a Clio',
      preco:
        'R$ 99 por trimestre, no cartão. É o preço do beta, e ele fica travado enquanto a sua assinatura estiver ativa.',
      condicoes: [
        '15 vagas por trimestre, cada uma com até 3 versões',
        'Cancela quando quiser: o acesso vai até o fim do trimestre pago',
        'Nos 7 dias depois de assinar, o Daniel devolve tudo: é só mandar um e-mail para ele',
      ],
      botao: 'Assinar por R$ 99/trimestre',
      abrindo: 'Abrindo o pagamento…',
      erro: 'Não deu para abrir o pagamento. Tente de novo.',
      stripe: 'O pagamento é pelo Stripe. O Daniel não vê o número do seu cartão.',
      termos: { antes: 'Ao assinar, você concorda com os ', link: 'termos de uso', depois: '.' },
      privacidade: { antes: 'O que acontece com os seus dados está na ', link: 'política de privacidade', depois: '.' },
    },
    esperando: { titulo: 'Recebi o seu pagamento', texto: 'A sua página abre em alguns segundos.' },
    pendente: {
      titulo: 'O pagamento não passou',
      texto: 'O Stripe não conseguiu cobrar o trimestre no seu cartão. Atualize o cartão e a sua página abre de novo.',
      gerir: 'Gerenciar assinatura',
      abrindo: 'Abrindo…',
    },
    baixar: { antes: 'O que você me contou continua seu, com ou sem assinatura: ', link: 'Baixar meu Corpus', depois: '.' },
  },
  en: {
    assinar: {
      titulo: 'Subscribe to Clio',
      preco:
        'R$ 99 per quarter, by card. Beta price, locked in for as long as your subscription stays active.',
      condicoes: [
        '15 jobs per quarter, each with up to 3 versions',
        'Cancel anytime: you keep access until the end of the quarter you paid for',
        'For 7 days after subscribing, you can get a full refund: just email Daniel',
      ],
      botao: 'Subscribe for R$ 99/quarter',
      abrindo: 'Opening the payment page…',
      erro: 'The payment page didn’t open. Try again.',
      stripe: 'Stripe handles the payment, and Daniel never sees your card number.',
      termos: { antes: 'When you subscribe, you agree to the ', link: 'terms of use', depois: '.' },
      privacidade: { antes: 'To see what happens to your data, read the ', link: 'privacy policy', depois: '.' },
    },
    esperando: { titulo: 'I got your payment', texto: 'Your page will open in a few seconds.' },
    pendente: {
      titulo: 'Your payment didn’t go through',
      texto: 'Stripe wasn’t able to charge your card for the quarter. Update the card, and your page will open again.',
      gerir: 'Manage subscription',
      abrindo: 'Opening…',
    },
    baixar: {
      antes: 'What you told me stays yours, subscribed or not: ',
      link: 'Download my Corpus',
      depois: '.',
    },
  },
};
