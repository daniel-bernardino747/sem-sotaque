// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** The browser's cookies, and the names of those written. */
const navegador = new Map<string, string>();
const gravados: string[] = [];
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (nome: string) => (navegador.has(nome) ? { name: nome, value: navegador.get(nome) } : undefined),
    set: (nome: string, valor: string) => {
      navegador.set(nome, valor);
      gravados.push(nome);
    },
  }),
}));
// `connection()` marks a page as per request; outside a request it throws.
vi.mock('next/server', async (original) => ({ ...(await original<object>()), connection: async () => {} }));

const { COOKIE_LINGUA, linguaAtual } = await import('@/lingua/servidor');
const { Landing } = await import('@/app/_landing/landing');
const { default: PaginaEmIngles } = await import('../page');
const { GET } = await import('./route');

beforeEach(() => {
  navegador.clear();
  gravados.length = 0;
  vi.stubEnv('MODO', 'hospedado');
  vi.stubEnv('INGLES', 'ligado');
});
afterEach(() => vi.unstubAllEnvs());

/** Where the route sends the browser. */
async function destino(): Promise<string> {
  try {
    await GET();
  } catch (e) {
    const digest = (e as { digest?: string }).digest ?? '';
    if (digest.startsWith('NEXT_REDIRECT')) return digest.split(';')[2];
    throw e;
  }
  throw new Error('it did not redirect');
}

describe('signing in from the landing in English (V22)', () => {
  it('starts the app in English', async () => {
    expect(await destino()).toBe('/entrar');
    expect(await linguaAtual()).toBe('en');
  });

  it.each(['pt', 'en'])('keeps a choice already made: %s', async (lingua) => {
    navegador.set(COOKIE_LINGUA, lingua);
    expect(await destino()).toBe('/entrar');
    expect(await linguaAtual()).toBe(lingua);
    expect(gravados).toEqual([]);
  });

  it('an invalid value is no choice: it starts in English', async () => {
    navegador.set(COOKIE_LINGUA, 'fr');
    await destino();
    expect(await linguaAtual()).toBe('en');
  });

  it('with the lock off, still leads to the sign-in, in Portuguese, and writes no cookie', async () => {
    vi.stubEnv('INGLES', '');
    expect(await destino()).toBe('/entrar');
    expect(await linguaAtual()).toBe('pt');
    expect(gravados).toEqual([]);
  });

  it('in MODO=local there is no landing: straight home, and no cookie', async () => {
    vi.stubEnv('MODO', 'local');
    expect(await destino()).toBe('/casa');
    expect(gravados).toEqual([]);
  });

  it.each([
    ['en', '/en/entrar'],
    ['pt', '/entrar'],
  ] as const)('every link to sign in on the landing in %s leads to %s', (lingua, caminho) => {
    const html = renderToStaticMarkup(createElement(Landing, { lingua }));
    const links = [...html.matchAll(/href="([^"]*entrar[^"]*)"/g)].map((m) => m[1]);
    expect(links).toEqual([caminho, caminho, caminho]);
  });

  it.each([undefined, 'pt', 'en'])('with the lock off and the cookie at %s, the landing at /en stays in English', async (valor) => {
    vi.stubEnv('INGLES', '');
    if (valor) navegador.set(COOKIE_LINGUA, valor);
    const html = renderToStaticMarkup(await PaginaEmIngles());
    expect(html).toMatch(/<div class="landing [^"]*" lang="en">/);
    expect(html).toContain('Subscribe');
    expect(gravados).toEqual([]);
  });
});
