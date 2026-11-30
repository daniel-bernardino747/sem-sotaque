// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CONSENTIMENTO_VERSAO, MUDOU_NO_V2, REACEITE_VERSAO, versaoNaLingua } from '@/conteudo/consentimento';

/** The browser's cookies, as `next/headers` reads them in a request. */
const navegador = new Map<string, string>();
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (nome: string) => (navegador.has(nome) ? { name: nome, value: navegador.get(nome) } : undefined),
  }),
}));

const { COOKIE_LINGUA } = await import('@/lingua/servidor');
const { textoParaMostrar, versaoMostrada } = await import('./texto-mostrado');

const SESSAO = 'uma-sessao';
/** A folder with invented texts, read in place of the app's: no English one goes into the app (V24). */
let pasta: string;
const arquivo = (versao: string) => path.join(pasta, 'src', 'conteudo', `consentimento-${versao}.md`);

beforeEach(() => {
  pasta = mkdtempSync(path.join(tmpdir(), 'consentimento-'));
  mkdirSync(path.join(pasta, 'src', 'conteudo'), { recursive: true });
  for (const versao of ['v2', 'v4']) writeFileSync(arquivo(versao), `Texto inventado ${versao}.`);
  vi.spyOn(process, 'cwd').mockReturnValue(pasta);
  vi.stubEnv('INGLES', 'ligado');
  navegador.clear();
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  delete MUDOU_NO_V2.en;
  rmSync(pasta, { recursive: true, force: true });
});

const aprovar = (versao: string) => writeFileSync(arquivo(versao), `Invented text ${versao}.`);

describe('the version offered in a language (V24)', () => {
  it('is English only with a text in English', () => {
    expect(versaoNaLingua('v4', 'en')).toBe('v4');
    aprovar('v4-en');
    expect(versaoNaLingua('v4', 'en')).toBe('v4-en');
    expect(versaoNaLingua('v4', 'pt')).toBe('v4');
  });

  it('for the second acceptance of v1, is English only if what changed is in English too', () => {
    aprovar('v2-en');
    expect(versaoNaLingua(REACEITE_VERSAO, 'en')).toBe('v2');
    MUDOU_NO_V2.en = 'An invented change.';
    expect(versaoNaLingua(REACEITE_VERSAO, 'en')).toBe('v2-en');
  });
});

describe('the text shown, in the language of the app', () => {
  it.each([
    ['in Portuguese', 'ligado', 'pt', true, 'v4'],
    ['in English, with its text', 'ligado', 'en', true, 'v4-en'],
    ['in English, with no text', 'ligado', 'en', false, 'v4'],
    ['with the cookie in English and the lock off', '', 'en', true, 'v4'],
  ])('%s', async (_quando, trava, cookie, comTexto, versao) => {
    vi.stubEnv('INGLES', trava);
    navegador.set(COOKIE_LINGUA, cookie);
    if (comTexto) aprovar('v4-en');
    const mostrado = await textoParaMostrar(SESSAO, CONSENTIMENTO_VERSAO);
    expect(mostrado).toMatchObject({ versao, lingua: versao === 'v4' ? 'pt' : 'en' });
    expect(versaoMostrada(SESSAO, CONSENTIMENTO_VERSAO, mostrado.selo)).toBe(versao);
  });
});

describe('the version an answer is for', () => {
  /** What the screen sends with the app in `lingua`. */
  async function selo(lingua: 'pt' | 'en', sessao = SESSAO, texto = CONSENTIMENTO_VERSAO) {
    navegador.set(COOKIE_LINGUA, lingua);
    return (await textoParaMostrar(sessao, texto)).selo;
  }

  it('is the one shown, whatever the cookie says by then', async () => {
    aprovar('v4-en');
    const [emPortugues, emIngles] = [await selo('pt'), await selo('en')];
    expect(versaoMostrada(SESSAO, 'v4', emPortugues)).toBe('v4');
    navegador.set(COOKIE_LINGUA, 'pt');
    expect(versaoMostrada(SESSAO, 'v4', emIngles)).toBe('v4-en');
  });

  it('is none without a seal, or with one nobody gave', async () => {
    aprovar('v4-en');
    const emPortugues = await selo('pt');
    const trocado = emPortugues.replace('v4', 'v4-en');
    expect(trocado).not.toBe(emPortugues);
    for (const forjado of [null, '', 'v4', 'v4-en', 'v4-en.', trocado, `${emPortugues}x`, emPortugues.slice(0, -1), new File([emPortugues], 'selo')])
      expect(versaoMostrada(SESSAO, 'v4', forjado)).toBeNull();
  });

  it('is none with a seal of another session, or of another text', async () => {
    expect(versaoMostrada(SESSAO, 'v4', await selo('pt', 'outra-sessao'))).toBeNull();
    expect(versaoMostrada(SESSAO, 'v4', await selo('pt', SESSAO, REACEITE_VERSAO))).toBeNull();
  });

  it('is none after a restart: the key is random, so nobody outside the server can make a seal', async () => {
    const antes = await selo('pt');
    delete (globalThis as Record<symbol, unknown>)[Symbol.for('clio.chave-do-texto-mostrado')];
    expect(versaoMostrada(SESSAO, 'v4', antes)).toBeNull();
    expect(versaoMostrada(SESSAO, 'v4', await selo('pt'))).toBe('v4');
  });

  it('is none once it is no longer offered: the lock went off, its file went away, or the text is another', async () => {
    aprovar('v4-en');
    const emIngles = await selo('en');
    expect(versaoMostrada(SESSAO, 'v5', emIngles)).toBeNull();
    vi.stubEnv('INGLES', '');
    expect(versaoMostrada(SESSAO, 'v4', emIngles)).toBeNull();
    vi.stubEnv('INGLES', 'ligado');
    expect(versaoMostrada(SESSAO, 'v4', emIngles)).toBe('v4-en');
    rmSync(arquivo('v4-en'));
    expect(versaoMostrada(SESSAO, 'v4', emIngles)).toBeNull();
  });
});
