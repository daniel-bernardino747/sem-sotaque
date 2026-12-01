// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** The browser's cookies, as `next/headers` reads them in a request. */
const navegador = new Map<string, string>();
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (nome: string) => (navegador.has(nome) ? { name: nome, value: navegador.get(nome) } : undefined),
  }),
}));

const { COOKIE_LINGUA, inglesDisponivel, linguaAtual } = await import('./servidor');

beforeEach(() => {
  navegador.clear();
  vi.stubEnv('INGLES', 'ligado');
});
afterEach(() => vi.unstubAllEnvs());

describe('the lock on English (V24)', () => {
  it('starts off, and only the exact value turns it on', () => {
    expect(inglesDisponivel({})).toBe(false);
    for (const valor of ['', 'desligado', '1', 'true', 'on', 'Ligado', ' ligado']) expect(inglesDisponivel({ INGLES: valor })).toBe(false);
    expect(inglesDisponivel({ INGLES: 'ligado' })).toBe(true);
  });
});

describe('the language of the app (V22)', () => {
  it('without the cookie, is Portuguese', async () => {
    expect(await linguaAtual()).toBe('pt');
  });

  it.each(['pt', 'en'] as const)('with the cookie, is the one chosen: %s', async (lingua) => {
    navegador.set(COOKIE_LINGUA, lingua);
    expect(await linguaAtual()).toBe(lingua);
  });

  it.each(['', 'fr', 'EN', 'en-US', 'toString', '__proto__'])('with an invalid value (%j), is Portuguese', async (valor) => {
    navegador.set(COOKIE_LINGUA, valor);
    expect(await linguaAtual()).toBe('pt');
  });

  it('with the lock off, is Portuguese even with the cookie in English', async () => {
    vi.stubEnv('INGLES', '');
    navegador.set(COOKIE_LINGUA, 'en');
    expect(await linguaAtual()).toBe('pt');
  });
});
