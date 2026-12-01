// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { readFileSync } from 'node:fs';
import path from 'node:path';

import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { HTML_LANG, LINGUAS, type Lingua } from '@/lingua';
import { ProvedorDaLingua } from '@/lingua/cliente';

/** The browser's cookies, as `next/headers` reads them in a request. */
const navegador = new Map<string, string>();
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (nome: string) => (navegador.has(nome) ? { name: nome, value: navegador.get(nome) } : undefined),
  }),
}));
// `connection()` marks a page as per request; outside a request it throws.
vi.mock('next/server', async (original) => ({ ...(await original<object>()), connection: async () => {} }));
// The error's button asks the router for the page again.
vi.mock('next/navigation', async (original) => ({ ...(await original<object>()), useRouter: () => ({ refresh() {} }) }));

const { COOKIE_LINGUA } = await import('@/lingua/servidor');
const { default: DeuErrado } = await import('../error');
const { default: NaoEncontrada } = await import('../not-found');
const { default: PaginaDoApagado } = await import('../apagado/page');

beforeEach(() => {
  navegador.clear();
  vi.stubEnv('INGLES', 'ligado');
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.doUnmock('@/lingua/cliente');
  vi.doUnmock('next/font/google');
  vi.resetModules();
});

/** An error with what no screen may show: what the person wrote, and what is inside the app. */
function erroComDetalhes() {
  const erro: Error & { digest?: string } = new Error('insert into mensagens: "ganho pouco na Padaria Inventada"');
  erro.name = 'DrizzleQueryError';
  erro.digest = 'digest-4815';
  return erro;
}
const DETALHES = /insert into|Padaria Inventada|DrizzleQueryError|digest-4815|\.tsx?:\d/;

const noErro = (lingua: Lingua) =>
  renderToStaticMarkup(
    createElement(ProvedorDaLingua, {
      lingua,
      children: createElement(DeuErrado, { error: erroComDetalhes(), reset: () => {} }),
    }),
  );

/** Each screen as the app sends it to someone who chose `lingua`. */
const TELAS: [nome: string, abrir: (lingua: Lingua) => Promise<string>, titulo: Record<Lingua, string>][] = [
  [
    'the error of a screen',
    async (lingua) => noErro(lingua),
    { pt: 'Algo deu errado nesta tela', en: 'Something went wrong on this screen' },
  ],
  [
    'the 404',
    async (lingua) => {
      navegador.set(COOKIE_LINGUA, lingua);
      return renderToStaticMarkup((await NaoEncontrada()) as ReactElement);
    },
    { pt: 'Página não encontrada', en: 'Page not found' },
  ],
  [
    '"dados apagados"',
    async (lingua) => {
      navegador.set(COOKIE_LINGUA, lingua);
      return renderToStaticMarkup(await PaginaDoApagado());
    },
    { pt: 'Seus dados foram apagados', en: 'Your data was deleted' },
  ],
];

describe.each(TELAS)('%s', (_nome, abrir, titulo) => {
  it.each(LINGUAS)('is in the look of the app and in the language chosen (%s), without Clio’s face', async (lingua) => {
    const html = await abrir(lingua);
    expect(html).toMatch(new RegExp(`<div class="clio-base clio-app[^"]*" lang="${HTML_LANG[lingua]}">`));
    expect(html).toContain(`<h1>${titulo[lingua]}</h1>`);
    expect(html).not.toMatch(/<img|clio-rosto|c-rosto/);
  });
});

describe('the server’s screens, with the lock off', () => {
  it('are in Portuguese, even with the cookie in English', async () => {
    vi.stubEnv('INGLES', '');
    navegador.set(COOKIE_LINGUA, 'en');
    expect(renderToStaticMarkup((await NaoEncontrada()) as ReactElement)).toContain('Página não encontrada');
    expect(renderToStaticMarkup(await PaginaDoApagado())).toContain('Seus dados foram apagados');
  });
});

describe('the error of a screen', () => {
  it.each(LINGUAS)('shows nothing of the error (%s), and has a way to try again and one home', (lingua) => {
    const html = noErro(lingua);
    expect(html).not.toMatch(DETALHES);
    expect(html).toMatch(/<button type="button" class="c-botao c-primario">/);
    expect(html).toMatch(/<a class="c-botao" href="\/casa">/);
  });
});

describe('the general error', () => {
  const abrir = async () => {
    const { default: DeuErradoNoTodo } = await import('../global-error');
    return renderToStaticMarkup(createElement(DeuErradoNoTodo, { error: erroComDetalhes() }));
  };

  it('is a whole page in Portuguese, readable on a phone, without Clio’s face', async () => {
    const html = await abrir();
    expect(html).toMatch(/^<html lang="pt-BR">/);
    expect(html).toContain('<meta name="viewport" content="width=device-width, initial-scale=1"/>');
    expect(html).toContain('<title>Clio</title>');
    expect(html).toContain('Algo deu errado');
    expect(html).toMatch(/<a [^>]*href="\/casa"/);
    expect(html).not.toContain('<img');
  });

  it('shows nothing of the error', async () => {
    expect(await abrir()).not.toMatch(DETALHES);
  });

  it('opens even when the language and the fonts fail to load', async () => {
    vi.resetModules();
    vi.doMock('@/lingua/cliente', () => {
      throw new Error('the language failed');
    });
    vi.doMock('next/font/google', () => {
      throw new Error('the fonts failed');
    });
    expect(await abrir()).toContain('Algo deu errado');
  });

  it('brings its own style, and nothing of the app but the report of the error', () => {
    const codigo = readFileSync(path.join(__dirname, '../global-error.tsx'), 'utf8');
    const importados = [...codigo.matchAll(/^import (?:[^;]*? from )?'([^']+)';/gm)].map((m) => m[1]);
    expect(importados).toEqual(['react', '@/erros/relato']);
    expect(codigo).not.toMatch(/url\(|@import|var\(--/);
  });
});
