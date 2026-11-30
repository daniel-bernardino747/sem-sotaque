// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { randomUUID } from 'node:crypto';
import { inspect } from 'node:util';

import { prerender } from 'react-dom/static';
import { afterAll, afterEach, beforeEach, describe, expect, inject, it, vi } from 'vitest';

import { VIEWPORT_CLARO } from '@/app/_visual/viewport';
import { apagarSessao, criarTester, entrar, type Perfil } from '@/db';
import { fecharDb } from '@/db/client';

import nextConfig from '../../../../next.config';

/** The browser's cookies, as `next/headers` reads and writes them in a request. */
const navegador = new Map<string, string>();
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (nome: string) => (navegador.has(nome) ? { name: nome, value: navegador.get(nome) } : undefined),
    set: (nome: string, valor: string) => void navegador.set(nome, valor),
    delete: (c: string | { name: string }) => void navegador.delete(typeof c === 'string' ? c : c.name),
  }),
}));
// `connection()` marks a page as per request; outside a request it throws.
vi.mock('next/server', async (original) => ({ ...(await original<object>()), connection: async () => {} }));

/** Who GitHub says signed in; null makes the code trade fail. */
let perfilDoGithub: Perfil | null;
vi.mock('@/conta/oauth', async (original) => ({
  ...(await original<typeof import('@/conta/oauth')>()),
  perfilDoRetorno: async () => {
    if (!perfilDoGithub) throw new Error('the code did not trade');
    return perfilDoGithub;
  },
}));

const { COOKIE_CONTA } = await import('@/conta/acesso');
const { COOKIE_OAUTH } = await import('@/conta/oauth');
const { voltarDoProvedor } = await import('@/conta/rotas-oauth');
const { COOKIE_LINGUA } = await import('@/lingua/servidor');
const pagina = await import('./page');
const { GET: irEntrar } = await import('./entrar/[provedor]/route');

const perfil = (): Perfil => ({ provedor: 'github', idNoProvedor: `link-${randomUUID()}`, email: null, nome: 'Inventada' });
const linkAntigo = () => criarTester({ apelido: 'Inventada do v0', origem: 'LinkedIn' });

afterAll(fecharDb);
beforeEach(() => {
  navegador.clear();
  vi.stubEnv('MODO', 'hospedado');
  vi.stubEnv('INGLES', '');
  vi.stubEnv('APP_URL', 'https://clio.exemplo.dev');
  vi.stubEnv('GITHUB_CLIENT_ID', 'id-de-teste');
  vi.stubEnv('GITHUB_CLIENT_SECRET', 'segredo-de-teste');
  vi.stubEnv('GOOGLE_CLIENT_ID', '');
  perfilDoGithub = perfil();
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

/** The cookie of an invented account, which also takes the link's Tester if there is one. */
async function conta(vincular?: string): Promise<string> {
  const r = await entrar(perfil(), { vincular });
  if (r.tipo !== 'entrou') throw new Error(r.tipo);
  return r.acesso;
}

/** What came out, or where the `redirect()` or `notFound()` thrown leads: Next reads the digest. */
async function destino(fazer: () => Promise<string | Response>): Promise<string> {
  try {
    const r = await fazer();
    return typeof r === 'string' ? r : `status ${r.status}`;
  } catch (e) {
    const digest = (e as { digest?: string }).digest ?? '';
    if (digest.startsWith('NEXT_REDIRECT')) return digest.split(';')[2];
    if (digest === 'NEXT_HTTP_ERROR_FALLBACK;404') return '404';
    throw e;
  }
}

/** The link's page: its HTML, or where it sent the browser. */
const abrir = (token: string) =>
  destino(async () => {
    const { prelude } = await prerender(await pagina.default({ params: Promise.resolve({ token }) }));
    return new Response(prelude).text();
  });

describe.skipIf(!inject('bancoDisponivel'))('a v0 link', () => {
  it('not linked yet, asks for a sign-in in the look of the app, signed in or not', async () => {
    const { token } = await linkAntigo();
    for (const acesso of [null, await conta()]) {
      if (acesso) navegador.set(COOKIE_CONTA, acesso);
      const html = await abrir(token);
      expect(html).toMatch(/^<div class="clio-base clio-app [^"]*" lang="pt-BR">/);
      expect(html).toContain('<h1>Agora o seu link pede uma conta</h1>');
      expect(html).not.toMatch(/<nav|<img|placa|faixa/);
    }
    expect(pagina.viewport).toEqual(VIEWPORT_CLARO);
  });

  it('linked, goes home for its account, to the sign-in signed out, and is a 404 for another account', async () => {
    const { token } = await linkAntigo();
    const dona = await conta(token);
    expect(await abrir(token)).toBe('/entrar');
    navegador.set(COOKIE_CONTA, dona);
    expect(await abrir(token)).toBe('/casa');
    navegador.set(COOKIE_CONTA, await conta());
    expect(await abrir(token)).toBe('404');
  });

  it('erased, says so in the look of the app; one that never existed is a 404', async () => {
    const { token, sessao } = await linkAntigo();
    await apagarSessao(sessao.id);
    const html = await abrir(token);
    expect(html).toMatch(/^<div class="clio-base clio-app [^"]*" lang="pt-BR">/);
    expect(html).not.toMatch(/<nav|<img|placa|faixa/);
    expect(html).toContain('Seus dados foram apagados');
    expect(html).toContain('Este link não abre mais nada.');
    expect(html).not.toContain(token);
    vi.stubEnv('INGLES', 'ligado');
    navegador.set(COOKIE_LINGUA, 'en');
    expect(await abrir(token)).toContain('Your data was deleted');

    expect(await abrir(`nunca-existiu-${randomUUID()}`)).toBe('404');
  });

  it('asks in the language chosen, and in Portuguese with the lock off', async () => {
    const { token } = await linkAntigo();
    navegador.set(COOKIE_LINGUA, 'en');
    expect(await abrir(token)).toContain('Entrar com GitHub');

    vi.stubEnv('INGLES', 'ligado');
    const html = await abrir(token);
    expect(html).toMatch(/^<div class="clio-base [^"]*" lang="en">/);
    expect(html).toContain('<h1>Your link now needs an account</h1>');
    expect(html).toContain('Sign in with GitHub');
    expect(html).not.toMatch(/Entr(ar|e) |conta/);
  });

  it('MODO=local opens the home, whatever the link', async () => {
    vi.stubEnv('MODO', 'local');
    expect(await abrir('qualquer')).toBe('/casa');
  });
});

describe.skipIf(!inject('bancoDisponivel'))('the token of a v0 link', () => {
  const ir = (token: string, provedor = 'github') =>
    destino(() =>
      irEntrar(new Request(`http://localhost:3000/s/${encodeURIComponent(token)}/entrar/${provedor}`), {
        params: Promise.resolve({ token, provedor }),
      }),
    );

  /** Back from GitHub, with the `state` it was given. */
  const voltar = (ida: string) => {
    const state = new URL(ida).searchParams.get('state');
    return destino(() => voltarDoProvedor(new Request(`http://localhost:3000/api/auth/callback/github?code=abc&state=${state}`), 'github'));
  };

  it('is on its page only in the path to the sign-in: no form, and no other link', async () => {
    const { token } = await linkAntigo();
    vi.stubEnv('INGLES', 'ligado');
    const html = await abrir(token);
    expect([...html.matchAll(/(?:href|src|action)="([^"]+)"/g)].map((m) => m[1])).toEqual([`/s/${token}/entrar/github`]);
    expect(html.split(token)).toHaveLength(2);
    expect(html).not.toContain('<form');
  });

  it("is in no address the sign-in goes through: the provider's, the home's or an error's", async () => {
    const { token } = await linkAntigo();
    const ida = await ir(token);
    expect(new URL(ida).origin).toBe('https://github.com');
    expect(decodeURIComponent(ida)).not.toContain(token);
    expect(await voltar(ida)).toBe('/casa');
    // The cookie that carried it is gone, and no other has it.
    expect(navegador.has(COOKIE_OAUTH)).toBe(false);
    expect([...navegador.values()].join()).not.toContain(token);

    // A second account, and a provider not set up here.
    navegador.clear();
    perfilDoGithub = perfil();
    expect(await voltar(await ir(token))).toBe('/entrar?erro=link');
    expect(await ir(token, 'google')).toBe('/entrar?erro=1');
  });

  it('is not in the log when the sign-in fails, nor when the database refuses the query', async () => {
    const log = (['error', 'warn', 'log', 'info'] as const).map((m) => vi.spyOn(console, m).mockImplementation(() => {}));
    const { token } = await linkAntigo();
    perfilDoGithub = null;
    expect(await voltar(await ir(token))).toBe('/entrar?erro=1');

    // Postgres refuses a NUL, and Drizzle's error has the values of the query.
    perfilDoGithub = perfil();
    expect(await voltar(await ir(`${token}\u0000`))).toBe('/entrar?erro=1');

    const escrito = log.flatMap((m) => m.mock.calls).map((linha) => linha.map((dito) => (typeof dito === 'string' ? dito : inspect(dito, { depth: null }))).join(' '));
    expect(escrito.filter((linha) => linha.includes('sign-in with github failed'))).toHaveLength(2);
    expect(escrito.join('\n')).not.toContain(token);
  });

  it('is not in the error the page throws when the database refuses the query', async () => {
    const token = `segredo-${randomUUID()}\u0000`;
    const erro = await pagina.default({ params: Promise.resolve({ token }) }).then(
      () => null,
      (e: unknown) => e,
    );
    expect(erro).toBeInstanceOf(Error);
    // Its own fields and its cause too: Drizzle's error has the values of the query in `params`.
    expect(inspect(erro, { depth: null, showHidden: true })).not.toContain('segredo-');
  });

  it('stays out of the request log, the referrer, shared caches and search engines', async () => {
    const { ignore } = (nextConfig.logging as { incomingRequests: { ignore: RegExp[] } }).incomingRequests;
    for (const caminho of ['/s/um-token', '/s/um-token/entrar/github', '/api/auth/callback/github']) {
      expect(ignore.some((regra) => regra.test(caminho)), caminho).toBe(true);
    }
    const doLink = (await nextConfig.headers!()).find((h) => h.source === '/s/:path*');
    expect(doLink?.headers).toEqual([
      { key: 'Referrer-Policy', value: 'no-referrer' },
      { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
      { key: 'Cache-Control', value: 'private, no-store' },
    ]);
  });
});
