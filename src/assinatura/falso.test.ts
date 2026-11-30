// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { afterEach, expect, it, vi } from 'vitest';

afterEach(() => vi.useRealTimers());

/** The module as a test file of its own loads it: from the start. */
async function emOutroArquivo() {
  vi.resetModules();
  const { checkoutConcluido, novosIds } = await import('./falso');
  const ids = novosIds();
  return [ids.sub, ids.cus, checkoutConcluido(ids, 'conta').id];
}

it('two files running in the same millisecond never invent the same id', async () => {
  vi.useFakeTimers({ now: new Date('2026-11-30T12:00:00Z'), toFake: ['Date'] });
  const ids = [...(await emOutroArquivo()), ...(await emOutroArquivo())];
  expect(new Set(ids).size).toBe(6);
});
