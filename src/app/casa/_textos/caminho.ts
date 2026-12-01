// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { CaminhoModelo } from '@/db/schema';
import type { Lingua } from '@/lingua';

interface TextosDoCaminho {
  nome: Record<CaminhoModelo, string>;
  falhou: (nome: string) => string;
  /** Around the link to the configuration. */
  confira: { antes: string; link: string; depois: string };
}

/** `MODO=local`: a generation failed through a subscription. */
export const TEXTOS_DO_CAMINHO: Record<Lingua, TextosDoCaminho> = {
  pt: {
    nome: {
      api: 'chave da API da Anthropic',
      assinatura_claude: 'assinatura do Claude',
      assinatura_chatgpt: 'assinatura do ChatGPT',
    },
    falhou: (nome) => `Falhou pela ${nome}.`,
    confira: {
      antes: 'Confira se ela continua logada em ',
      link: 'Configuração',
      depois: ': eu não passo sozinho para a chave da API.',
    },
  },
  en: {
    nome: {
      api: 'Anthropic API key',
      assinatura_claude: 'Claude subscription',
      assinatura_chatgpt: 'ChatGPT subscription',
    },
    falhou: (nome) => `It failed through the ${nome}.`,
    confira: {
      antes: 'Check that it’s still signed in under ',
      link: 'Settings',
      depois: ': I never switch to the API key on my own.',
    },
  },
};
