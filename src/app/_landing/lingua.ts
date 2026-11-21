// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

/** The landing's two languages, and where each page lives (step 29). Apart from textos.tsx so the client bundle does not carry the words of both. */
export type Lingua = 'pt' | 'en';

export const ROTA: Record<Lingua, string> = { pt: '/', en: '/en' };
