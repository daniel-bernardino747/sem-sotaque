// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Lingua } from '@/lingua';

/** The words around the PT/EN button, from the approved prototype. */
export const TEXTOS_DA_LINGUA: Record<Lingua, { titulo: string; dica: string }> = {
  pt: { titulo: 'Língua', dica: 'Vale neste navegador. A entrevista é sempre em português.' },
  en: { titulo: 'Language', dica: 'Applies to this browser. The interview is always in Portuguese.' },
};
