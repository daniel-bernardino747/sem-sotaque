// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** The browser's cookies, and everything written to them, with its options. */
const navegador = new Map<string, string>();
const gravados: { nome: string; valor: string; opcoes: unknown }[] = [];
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (nome: string) => (navegador.has(nome) ? { name: nome, value: navegador.get(nome) } : undefined),
    set: (nome: string, valor: string, opcoes: unknown) => {
      navegador.set(nome, valor);
      gravados.push({ nome, valor, opcoes });
    },
  }),
}));

const { COOKIE_LINGUA, linguaAtual } = await import('./servidor');
const { escolherLingua } = await import('./acoes');

beforeEach(() => {
  navegador.clear();
  gravados.length = 0;
  vi.stubEnv('INGLES', 'ligado');
});
afterEach(() => vi.unstubAllEnvs());

/** A press on PT or EN. */
function apertar(valor?: string) {
  const form = new FormData();
  if (valor !== undefined) form.set('lingua', valor);
  return escolherLingua(form);
}

describe('the PT/EN button (V22)', () => {
  it('keeps the choice in this browser for a year, and the app follows it', async () => {
    await apertar('en');
    expect(await linguaAtual()).toBe('en');
    await apertar('pt');
    expect(await linguaAtual()).toBe('pt');
    expect(gravados.map((g) => [g.nome, g.valor])).toEqual([
      [COOKIE_LINGUA, 'en'],
      [COOKIE_LINGUA, 'pt'],
    ]);
    expect(gravados[0].opcoes).toMatchObject({ httpOnly: true, sameSite: 'lax', path: '/', maxAge: 365 * 24 * 60 * 60 });
  });

  it.each([undefined, '', 'fr', 'en-US'])('a forged value (%j) writes nothing', async (valor) => {
    await apertar(valor);
    expect(gravados).toEqual([]);
  });

  it.each(['pt', 'en'])('with the lock off, a forged press on %s writes nothing', async (valor) => {
    vi.stubEnv('INGLES', '');
    await apertar(valor);
    expect(gravados).toEqual([]);
  });
});
