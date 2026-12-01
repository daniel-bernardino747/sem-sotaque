// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { HTML_LANG, type Lingua } from '@/lingua';

/** "27 de outubro" or "October 27", in Brazil's time. */
export const dataCurta = (d: Date, lingua: Lingua) =>
  d.toLocaleDateString(HTML_LANG[lingua], { day: 'numeric', month: 'long', timeZone: 'America/Sao_Paulo' });
