// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** The browser's cookies, as `next/headers` reads them in a request. */
const navegador = new Map<string, string>();
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (nome: string) => (navegador.has(nome) ? { name: nome, value: navegador.get(nome) } : undefined),
  }),
}));

const { useLingua } = await import('@/lingua/cliente');
const { COOKIE_LINGUA } = await import('@/lingua/servidor');
const { default: RootLayout } = await import('./layout');

beforeEach(() => {
  navegador.clear();
  vi.stubEnv('INGLES', 'ligado');
});
afterEach(() => vi.unstubAllEnvs());

/** A client component that says the language it reads. */
const Lida = () => createElement('i', null, useLingua());

/** The document around a page, as the server sends it. */
const pagina = async () => renderToStaticMarkup(await RootLayout({ children: createElement(Lida) }));

describe('the language of the page (V22)', () => {
  it.each([
    [undefined, 'pt-BR', 'pt'],
    ['pt', 'pt-BR', 'pt'],
    ['en', 'en', 'en'],
    ['fr', 'pt-BR', 'pt'],
  ])('with the cookie at %s, is %s, for the client components too, from the first byte', async (valor, lang, lida) => {
    if (valor) navegador.set(COOKIE_LINGUA, valor);
    const html = await pagina();
    expect(html).toContain(`<html lang="${lang}"`);
    expect(html).toContain(`<i>${lida}</i>`);
  });

  it('with the lock off, is Portuguese even with the cookie in English', async () => {
    vi.stubEnv('INGLES', '');
    navegador.set(COOKIE_LINGUA, 'en');
    const html = await pagina();
    expect(html).toContain('<html lang="pt-BR"');
    expect(html).toContain('<i>pt</i>');
  });

  it('in English, a screen that does not say its language is marked as Portuguese: the old ones are', async () => {
    navegador.set(COOKIE_LINGUA, 'en');
    expect(await pagina()).toContain('<body lang="pt-BR">');
  });
});
