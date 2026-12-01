// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Sessao } from '@/db';

/**
 * Whether `daPagina`, as it came from the page, is the signed-in session: a
 * page says which session it was made for, and what it sends is for that one.
 * It only refuses: the session always comes from the sign-in. It can be
 * anything (a form, a state, nothing), so it is compared and never used.
 */
export function ehDaPagina(sessao: Pick<Sessao, 'id'> | null, daPagina: unknown): boolean {
  return sessao !== null && daPagina === sessao.id;
}

/**
 * The JSON body of a request from a page (null when it is not JSON), and
 * whether its `daPagina` is the signed-in session.
 */
export async function lerCorpoDaPagina(request: Request, sessao: Pick<Sessao, 'id'>): Promise<{ corpo: unknown; daPagina: boolean }> {
  const corpo: unknown = await request.json().catch(() => null);
  const daPagina = typeof corpo === 'object' && corpo !== null && 'daPagina' in corpo ? corpo.daPagina : undefined;
  return { corpo, daPagina: ehDaPagina(sessao, daPagina) };
}
