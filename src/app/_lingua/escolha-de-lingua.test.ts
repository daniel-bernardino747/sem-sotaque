// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** The browser's cookies, as `next/headers` reads them in a request. */
const navegador = new Map<string, string>();
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (nome: string) => (navegador.has(nome) ? { name: nome, value: navegador.get(nome) } : undefined),
  }),
}));

const { EscolhaDeLingua } = await import('./escolha-de-lingua');
const { COOKIE_LINGUA } = await import('@/lingua/servidor');

beforeEach(() => {
  navegador.clear();
  vi.stubEnv('INGLES', 'ligado');
});
afterEach(() => vi.unstubAllEnvs());

/** Each button: its value, whether it is the current one, and its word. */
async function botoes() {
  const html = renderToStaticMarkup(await EscolhaDeLingua());
  return [...html.matchAll(/<button ([^>]*)>([^<]*)<\/button>/g)].map(([, atributos, texto]) => [
    /value="([^"]*)"/.exec(atributos)?.[1],
    /aria-pressed="([^"]*)"/.exec(atributos)?.[1],
    texto,
  ]);
}

describe('the PT/EN button, in the Conta and ready for the sign-in (V22)', () => {
  it('marks the current language', async () => {
    expect(await botoes()).toEqual([
      ['pt', 'true', 'PT'],
      ['en', 'false', 'EN'],
    ]);
    navegador.set(COOKIE_LINGUA, 'en');
    expect(await botoes()).toEqual([
      ['pt', 'false', 'PT'],
      ['en', 'true', 'EN'],
    ]);
  });

  it('says what it chooses, in the current language', async () => {
    expect(renderToStaticMarkup(await EscolhaDeLingua())).toContain('role="group" aria-label="Língua"');
    navegador.set(COOKIE_LINGUA, 'en');
    expect(renderToStaticMarkup(await EscolhaDeLingua())).toContain('role="group" aria-label="Language"');
  });

  it('does not exist with the lock off, even with the cookie in English', async () => {
    vi.stubEnv('INGLES', '');
    navegador.set(COOKIE_LINGUA, 'en');
    expect(await EscolhaDeLingua()).toBeNull();
  });
});
