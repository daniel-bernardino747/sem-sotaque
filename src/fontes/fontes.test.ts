// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

const SRC = path.join(__dirname, '..');
const PASTAS = ['azeret-mono', 'instrument-sans', 'jetbrains-mono', 'schibsted-grotesk'];
const ARQUIVOS = ['latin-ext.woff2', 'latin.woff2'];

describe('the fonts are in the repository', () => {
  it('nothing in src loads a font from Google', () => {
    // Split, so that this file does not find itself.
    const proibidos = ['next/font/' + 'google', 'fonts.' + 'googleapis.com', 'fonts.' + 'gstatic.com'];
    const codigo = readdirSync(SRC, { recursive: true, encoding: 'utf8' }).filter((a) => /\.(tsx?|css)$/.test(a));
    expect(codigo.length).toBeGreaterThan(100);
    expect(codigo.filter((a) => proibidos.some((p) => readFileSync(path.join(SRC, a), 'utf8').includes(p)))).toEqual([]);
  });

  it('each font is here', () => {
    const pastas = readdirSync(__dirname, { withFileTypes: true }).filter((e) => e.isDirectory());
    expect(pastas.map((e) => e.name).sort()).toEqual(PASTAS);
  });

  it.each(PASTAS)('%s: the two subsets, next to the license and where each file came from', (pasta) => {
    const ler = (arquivo: string) => readFileSync(path.join(__dirname, pasta, arquivo));
    expect(readdirSync(path.join(__dirname, pasta)).sort()).toEqual(['OFL.txt', 'ORIGEM.md', ...ARQUIVOS]);
    expect(ler('OFL.txt').toString('utf8')).toMatch(/^Copyright [\s\S]*SIL OPEN FONT LICENSE Version 1\.1/);

    const origem = ler('ORIGEM.md').toString('utf8');
    for (const arquivo of ARQUIVOS) {
      const bytes = ler(arquivo);
      expect(bytes.subarray(0, 4).toString('latin1')).toBe('wOF2');
      // A file changed without its origin would keep the wrong one.
      const linha = origem.split('\n').find((l) => l.includes(`\`${arquivo}\``));
      expect(linha).toContain(createHash('sha256').update(bytes).digest('hex'));
    }
  });
});
