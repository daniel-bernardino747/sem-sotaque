// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Lingua } from '@/lingua';

interface TextosPublicos {
  links: { termos: string; privacidade: string; codigo: string };
  erro: { titulo: string; texto: string; deNovo: string; voltar: string };
  naoEncontrada: { titulo: string; texto: string };
  apagado: { titulo: string; texto: string; comConta: string; comLink: string; obrigado: string; comecar: string };
}

/**
 * The words of the screens outside the four areas. They are not in the
 * prototype: the Portuguese is what the app already said, and the English
 * still waits for Daniel's approval. The general error (global-error.tsx) has
 * its own words, only in Portuguese: it counts on nothing else.
 */
export const TEXTOS_PUBLICOS: Record<Lingua, TextosPublicos> = {
  pt: {
    links: { termos: 'Termos de uso', privacidade: 'Política de privacidade', codigo: 'Código-fonte' },
    erro: {
      titulo: 'Algo deu errado nesta tela',
      texto: 'O que você já tinha enviado está guardado. Tente abrir de novo; se continuar, volte daqui a pouco.',
      deNovo: 'Abrir de novo',
      voltar: 'Voltar para a minha página',
    },
    naoEncontrada: { titulo: 'Página não encontrada', texto: 'Confira se o link foi copiado inteiro.' },
    apagado: {
      titulo: 'Seus dados foram apagados',
      texto: 'O currículo, as respostas e tudo o que saiu deles não existem mais.',
      comConta: 'A sua conta saiu junto.',
      comLink: 'Este link não abre mais nada.',
      obrigado: 'Obrigado por ter testado.',
      comecar: 'Começar de novo',
    },
  },
  en: {
    links: { termos: 'Terms of use', privacidade: 'Privacy policy', codigo: 'Source code' },
    erro: {
      titulo: 'Something went wrong on this screen',
      texto: 'What you had already sent is saved. Try opening it again; if it keeps happening, come back in a little while.',
      deNovo: 'Open it again',
      voltar: 'Back to my page',
    },
    naoEncontrada: { titulo: 'Page not found', texto: 'Check that the whole link was copied.' },
    apagado: {
      titulo: 'Your data was deleted',
      texto: 'The résumé, the answers and everything that came from them no longer exist.',
      comConta: 'Your account was deleted too.',
      comLink: 'This link doesn’t open anything anymore.',
      obrigado: 'Thank you for testing it.',
      comecar: 'Start over',
    },
  },
};
