// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { randomUUID } from 'node:crypto';

import { prerender } from 'react-dom/static';
import { afterAll, afterEach, beforeEach, describe, expect, inject, it, vi } from 'vitest';

import { VIEWPORT_CLARO } from '@/app/_visual/viewport';
import { entrar } from '@/db';
import { fecharDb } from '@/db/client';

/** The browser's cookies, as `next/headers` would read them in a request. */
const navegador = new Map<string, string>();
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (nome: string) => (navegador.has(nome) ? { name: nome, value: navegador.get(nome) } : undefined),
  }),
}));

const { COOKIE_CONTA } = await import('@/conta/acesso');
const { COOKIE_LINGUA } = await import('@/lingua/servidor');
const pagina = await import('./page');

afterAll(fecharDb);
beforeEach(() => {
  navegador.clear();
  vi.stubEnv('MODO', 'hospedado');
  vi.stubEnv('INGLES', '');
  for (const provedor of ['GITHUB', 'GOOGLE']) {
    vi.stubEnv(`${provedor}_CLIENT_ID`, 'id-de-teste');
    vi.stubEnv(`${provedor}_CLIENT_SECRET`, 'segredo-de-teste');
  }
});
afterEach(() => vi.unstubAllEnvs());

/** The page as the server sends it, with `erro` in the address. */
async function abrir(erro?: string): Promise<string> {
  const { prelude } = await prerender(await pagina.default({ searchParams: Promise.resolve({ erro }) }));
  return new Response(prelude).text();
}

const semTags = (trecho: string) => trecho.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const alerta = (html: string) => /<p[^>]*role="alert"[^>]*>([\s\S]*?)<\/p>/.exec(html)?.[1];
/** The links to a provider, and what each one says. */
const provedores = (html: string) =>
  [...html.matchAll(/<a [^>]*?href="(\/api\/auth\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => [m[1], semTags(m[2])]);

const emIngles = () => {
  vi.stubEnv('INGLES', 'ligado');
  navegador.set(COOKIE_LINGUA, 'en');
};

describe('the sign-in page', () => {
  it('is in the look of the app, light, with no menu and no link to the Conta', async () => {
    const html = await abrir();
    expect(html).toMatch(/^<div class="clio-base clio-app [^"]*" lang="pt-BR">/);
    expect(html).not.toMatch(/<nav|\/casa|placa|faixa/);
    expect(pagina.viewport).toEqual(VIEWPORT_CLARO);
  });

  it('has each provider set up here, and only those', async () => {
    expect(provedores(await abrir())).toEqual([
      ['/api/auth/github', 'Entrar com GitHub'],
      ['/api/auth/google', 'Entrar com Google'],
    ]);
    vi.stubEnv('GOOGLE_CLIENT_ID', '');
    expect(provedores(await abrir())).toEqual([['/api/auth/github', 'Entrar com GitHub']]);
  });

  it('keeps the terms, the policy and the source code at hand', async () => {
    const html = await abrir();
    for (const caminho of ['/termos', '/privacidade', 'https://github.com/']) expect(html).toContain(`href="${caminho}`);
  });

  it.each([
    ['1', 'Não deu para entrar. Tente de novo.', 'Couldn’t sign you in. Try again.'],
    [
      'link',
      'Este link já é de outra conta. Entre com a conta que você usou da primeira vez.',
      'This link already belongs to another account. Sign in with the account you used the first time.',
    ],
  ])('says what went wrong with the error %s, in the two languages', async (erro, pt, en) => {
    expect(alerta(await abrir(erro))).toBe(pt);
    emIngles();
    expect(alerta(await abrir(erro))).toBe(en);
  });

  it.each([undefined, '', '2', 'toString', 'texto-do-endereco'])('shows no error for %j, and never what the address says', async (erro) => {
    const html = await abrir(erro);
    expect(alerta(html)).toBeUndefined();
    expect(html).not.toContain('texto-do-endereco');
  });

  it('in English, is all in English, its title too', async () => {
    emIngles();
    const html = await abrir();
    expect(html).toMatch(/^<div class="clio-base [^"]*" lang="en">/);
    expect(html).toContain('<h1>Sign in</h1>');
    expect(provedores(html).map(([, texto]) => texto)).toEqual(['Sign in with GitHub', 'Sign in with Google']);
    expect(html).toContain('The interview is in Portuguese.');
    expect(html).not.toMatch(/Entr(ar|e) |Termos|Privacidade|senha/);
    expect(await pagina.generateMetadata()).toEqual({ title: 'Sign in · Clio', robots: { index: false, follow: false } });
  });

  it('has PT/EN only with English available: with the lock off, it is in Portuguese whatever the cookie says', async () => {
    vi.stubEnv('INGLES', 'ligado');
    expect(await abrir()).toMatch(/<button[^>]*value="en"/);

    vi.stubEnv('INGLES', '');
    navegador.set(COOKIE_LINGUA, 'en');
    const html = await abrir();
    expect(html).not.toMatch(/<button|<form/);
    expect(html).toContain('<h1>Entrar</h1>');
    expect((await pagina.generateMetadata()).title).toBe('Entrar · Clio');
  });

  it.skipIf(!inject('bancoDisponivel'))('signed in already, goes home', async () => {
    const r = await entrar({ provedor: 'github', idNoProvedor: `entrada-${randomUUID()}`, email: null, nome: 'Inventada' });
    if (r.tipo !== 'entrou') throw new Error(r.tipo);
    navegador.set(COOKIE_CONTA, r.acesso);
    await expect(abrir()).rejects.toMatchObject({ digest: expect.stringMatching(/^NEXT_REDIRECT;[a-z]+;\/casa;/) });
  });
});
