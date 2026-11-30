// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { readdirSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import { isValidElement } from 'react';
import { describe, expect, it } from 'vitest';

import { LINGUAS } from '.';

const APP = path.join(__dirname, '../app');

/** The files of words: whatever is in a folder named `_textos`, anywhere in the app. A new one needs no list. Words kept elsewhere, as the landing's, are not read. */
const ARQUIVOS = readdirSync(APP, { recursive: true, encoding: 'utf8' })
  .map((arquivo) => arquivo.replaceAll('\\', '/'))
  .filter((arquivo) => /(^|\/)_textos\/.+\.tsx?$/.test(arquivo) && !/\.test\.tsx?$/.test(arquivo));

const grupo = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !isValidElement(v);

/**
 * Where the two languages do not match: a text in only one of them, an empty
 * one, or a phrase left the same. The typecheck misses the last two, and an
 * optional field. One word or a name may be the same in both. The words
 * inside a function or an element are not read, only that both have it.
 */
function faltas(pt: unknown, en: unknown, onde = ''): string[] {
  if (grupo(pt) && grupo(en)) {
    const campos = new Set([...Object.keys(pt), ...Object.keys(en)]);
    return [...campos].flatMap((campo) => faltas(pt[campo], en[campo], `${onde}.${campo}`));
  }
  const vazio = (v: unknown) => v === undefined || v === null || (typeof v === 'string' && v.trim() === '');
  if (vazio(pt) || vazio(en) || typeof pt !== typeof en || grupo(pt) !== grupo(en)) return [onde];
  // A word that goes on in lower case: "Apagar tudo", not "Claude Code".
  const frase = typeof pt === 'string' && /\p{L}\s+\p{Ll}/u.test(pt);
  return frase && pt === en ? [onde] : [];
}

describe('what counts as a text without a translation (V25)', () => {
  it.each([
    ['a text in only one language', { a: 'Sair', b: 'Voltar' }, { a: 'Sign out' }, ['.b']],
    ['an optional text in only one language', { a: undefined }, { a: 'Sign out' }, ['.a']],
    ['an empty text', { a: { b: 'Sair' } }, { a: { b: ' ' } }, ['.a.b']],
    ['a shorter list', { a: ['um', 'dois'] }, { a: ['one'] }, ['.a.1']],
    ['a function on one side only', { a: () => 'Sair' }, { a: 'Sign out' }, ['.a']],
    ['a sentence left as it was', { a: 'Não dá para desfazer.' }, { a: 'Não dá para desfazer.' }, ['.a']],
    ['a short label left as it was', { a: 'Apagar tudo?' }, { a: 'Apagar tudo?' }, ['.a']],
    ['nothing: a name is the same in both', { a: 'Claude Code', b: () => 'x' }, { a: 'Claude Code', b: () => 'y' }, []],
  ])('%s', (_caso, pt, en, esperado) => {
    expect(faltas(pt, en)).toEqual(esperado);
  });
});

describe('the words of the app, in the two languages side by side (V25)', () => {
  it('are found, in every area', () => {
    for (const arquivo of ['casa/_textos/conta.ts', 'casa/_textos/moldura.ts', 'casa/_textos/apagar.ts', '_lingua/_textos/lingua.ts'])
      expect(ARQUIVOS).toContain(arquivo);
  });

  it.each(ARQUIVOS)('%s has every text in both', async (arquivo) => {
    const modulo = (await import(/* @vite-ignore */ pathToFileURL(path.join(APP, arquivo)).href)) as Record<string, unknown>;
    const tabelas = Object.entries(modulo).filter(([, valor]) => grupo(valor));
    expect(tabelas.length).toBeGreaterThan(0);
    for (const [nome, tabela] of tabelas) {
      expect(Object.keys(tabela as object).sort(), nome).toEqual([...LINGUAS].sort());
      const { pt, en } = tabela as Record<string, unknown>;
      expect(faltas(pt, en), nome).toEqual([]);
    }
  });
});
