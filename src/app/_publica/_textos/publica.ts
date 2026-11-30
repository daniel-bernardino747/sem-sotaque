// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Lingua } from '@/lingua';

interface TextosPublicos {
  links: { termos: string; privacidade: string; codigo: string };
}

/**
 * The words of the screens outside the four areas. They are not in the
 * prototype: the Portuguese is what the app already said, and the English
 * still waits for Daniel's approval.
 */
export const TEXTOS_PUBLICOS: Record<Lingua, TextosPublicos> = {
  pt: {
    links: { termos: 'Termos de uso', privacidade: 'Política de privacidade', codigo: 'Código-fonte' },
  },
  en: {
    links: { termos: 'Terms of use', privacidade: 'Privacy policy', codigo: 'Source code' },
  },
};
