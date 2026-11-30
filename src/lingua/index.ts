// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

/**
 * The languages of the interface (V22). Only the interface: the interview, its
 * fixed phrases, what the person tells and the e-mails stay in Portuguese (V23).
 * Safe for the client; what reads the cookie and the lock is in `servidor.ts`.
 */
export const LINGUAS = ['pt', 'en'] as const;
export type Lingua = (typeof LINGUAS)[number];

/** The `lang` of each language, for the markup. */
export const HTML_LANG: Record<Lingua, string> = { pt: 'pt-BR', en: 'en' };

/** The language a value names, or null for anything else. */
export function lerLingua(valor: unknown): Lingua | null {
  return LINGUAS.find((l) => l === valor) ?? null;
}
