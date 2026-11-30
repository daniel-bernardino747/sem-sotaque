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
  rodape: { termos: string; privacidade: string; codigo: string };
}

/**
 * The sign-in's words, from the approved prototype: its note is not the same
 * in the two languages. Not in it, and still to be approved: the errors in
 * English (the Portuguese is what the app already said).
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
    rodape: { termos: 'Terms of use', privacidade: 'Privacy', codigo: 'Source code' },
  },
};
