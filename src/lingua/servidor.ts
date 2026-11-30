// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { cookies } from 'next/headers';

import { lerLingua, type Lingua } from '.';

export const COOKIE_LINGUA = 'sem_sotaque_lingua';

/**
 * The one lock on English (V24): off unless `INGLES=ligado`, read on the server
 * per request. Neither the cookie nor a screen can turn it on, and any other
 * value keeps it off. In production, only the approval of the legal texts in
 * English (#35) turns it on.
 */
export function inglesDisponivel(env: Record<string, string | undefined> = process.env): boolean {
  return env.INGLES === 'ligado';
}

/** What this browser chose, or null: no cookie, or an invalid value. */
async function escolhida(): Promise<Lingua | null> {
  return lerLingua((await cookies()).get(COOKIE_LINGUA)?.value);
}

/** The language to show the app in: the one chosen, if the lock allows it; otherwise, Portuguese. */
export async function linguaAtual(): Promise<Lingua> {
  // The cookie is read even with the lock off: it makes the page per request,
  // so a build never freezes the lock it had into the page.
  const lingua = await escolhida();
  return (inglesDisponivel() && lingua) || 'pt';
}
