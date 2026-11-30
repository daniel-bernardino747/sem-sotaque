// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Lingua } from '@/lingua';

/** Where the landing lives in each language (step 29). Apart from textos.tsx so the client bundle does not carry the words of both. */
export const ROTA: Record<Lingua, string> = { pt: '/', en: '/en' };
