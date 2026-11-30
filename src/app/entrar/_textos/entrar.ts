// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Lingua } from '@/lingua';

interface TextosDaEntrada {
  titulo: string;
  texto: string;
  aviso: string;
  /** `nome` is the provider's. */
  entrarCom: (nome: string) => string;
  /** `link`: the v0 link is another account's. `geral`: anything else. */
  erros: { geral: string; link: string };
  /** A v0 link not linked to an account yet (`/s/<token>`). */
  vincular: { titulo: string; texto: string };
  rodape: { termos: string; privacidade: string; codigo: string };
}

/**
 * The sign-in's words, from the approved prototype: its note is not the same
 * in the two languages. Not in it, and still to be approved: the errors and
 * the v0 link in English (the Portuguese is what the app already said).
 */
export const TEXTOS_DA_ENTRADA: Record<Lingua, TextosDaEntrada> = {
  pt: {
    titulo: 'Entrar',
    texto: 'Entre com o GitHub ou com o Google. Não peço senha.',
    aviso: 'Clio é o novo nome do sem-sotaque. Se você já tinha conta, ela continua a mesma.',
    entrarCom: (nome) => `Entrar com ${nome}`,
    erros: {
      geral: 'Não deu para entrar. Tente de novo.',
      link: 'Este link já é de outra conta. Entre com a conta que você usou da primeira vez.',
    },
    vincular: {
      titulo: 'Agora o seu link pede uma conta',
      texto:
        'Para guardar o que você já me contou, entre com o GitHub ou com o Google. Da próxima vez, é só entrar: este link não abre mais nada sozinho.',
    },
    rodape: { termos: 'Termos de uso', privacidade: 'Privacidade', codigo: 'Código-fonte' },
  },
  en: {
    titulo: 'Sign in',
    texto: 'Sign in with GitHub or Google. No password needed.',
    aviso: 'The interview is in Portuguese. Your résumé comes out in English.',
    entrarCom: (nome) => `Sign in with ${nome}`,
    erros: {
      geral: 'Couldn’t sign you in. Try again.',
      link: 'This link already belongs to another account. Sign in with the account you used the first time.',
    },
    vincular: {
      titulo: 'Your link now needs an account',
      texto:
        'To keep what you already told me, sign in with GitHub or Google. Next time, just sign in: this link no longer opens anything by itself.',
    },
    rodape: { termos: 'Terms of use', privacidade: 'Privacy', codigo: 'Source code' },
  },
};
