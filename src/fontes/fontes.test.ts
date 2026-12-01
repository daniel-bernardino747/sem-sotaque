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

/** The `localFont` calls of a file, as next/font reads them: from the source, at build time. */
function chamadas(arquivo: string) {
  const codigo = readFileSync(path.join(SRC, arquivo), 'utf8');
  return [...codigo.matchAll(/^(?:export )?const (\w+) = localFont\(\{\n([\s\S]*?)^\}\);/gm)].map(([, nome, corpo]) => {
    const valor = (regex: RegExp) => regex.exec(corpo)?.[1];
    return {
      nome,
      arquivos: [...new Set([...corpo.matchAll(/path: '[^']*\/fontes\/([^']+)'/g)].map((m) => m[1]))],
      pesos: [...corpo.matchAll(/weight: '(\d+)'/g)].map((m) => m[1]).join(' '),
      display: valor(/display: '(\w+)'/),
      variavel: valor(/variable: '([\w-]+)'/),
      familia: valor(/prop: 'font-family', value: '([^']+)'/),
      reserva: valor(/fallback: \['([^']+)'\]/),
      ajuste: valor(/adjustFontFallback: (\w+)/),
      faixa: valor(/prop: 'unicode-range', value: '([^']+)'/),
    };
  });
}

/** What Google gives each subset. */
const LATIN = 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD';
const LATIN_EXT =
  'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF';

describe('each face is one family of two subsets', () => {
  const todas = [...chamadas('app/_visual/fontes.ts'), ...chamadas('app/layout.tsx')];
  const FACES = [
    { pasta: 'instrument-sans', variavel: '--l-instrument', pesos: '400 500 600 700' },
    { pasta: 'schibsted-grotesk', variavel: '--l-schibsted', pesos: '600 700 800' },
    { pasta: 'jetbrains-mono', variavel: '--l-jetbrains', pesos: '400 500 600 800' },
    { pasta: 'azeret-mono', variavel: '--mono-carregada', pesos: '400 600' },
  ];

  it('and there is no other call, in any file of src', () => {
    expect(todas).toHaveLength(2 * FACES.length);
    const codigo = readdirSync(SRC, { recursive: true, encoding: 'utf8' }).filter((a) => /\.tsx?$/.test(a) && !a.endsWith('.test.ts'));
    const comFonte = codigo.filter((a) => readFileSync(path.join(SRC, a), 'utf8').includes("from 'next/font/"));
    expect(comFonte.map((a) => a.replaceAll('\\', '/')).sort()).toEqual(['app/_visual/fontes.ts', 'app/layout.tsx']);
    const chamadasNoTexto = comFonte.flatMap((a) => readFileSync(path.join(SRC, a), 'utf8').match(/\blocalFont\(/g) ?? []);
    expect(chamadasNoTexto).toHaveLength(todas.length);
  });

  it.each(FACES)('$pasta: the same weights in both, and each with its own range', ({ pasta, variavel, pesos }) => {
    const latin = todas.find((c) => c.variavel === variavel);
    const ext = todas.find((c) => c.arquivos.includes(`${pasta}/latin-ext.woff2`));
    expect(latin).toMatchObject({ arquivos: [`${pasta}/latin.woff2`], pesos, display: 'swap' });
    expect(latin?.faixa).toBe(LATIN);
    expect(ext).toMatchObject({ arquivos: [`${pasta}/latin-ext.woff2`], pesos, display: 'swap', variavel: undefined });
    expect(ext?.faixa).toBe(LATIN_EXT);
    // Both ranges have U+0304, U+0308 and U+0329, and the last face wins: latin, as from Google.
    expect(todas.indexOf(ext!)).toBeLessThan(todas.indexOf(latin!));

    // Turbopack puts the name of the const in the variable, even when the call
    // declares another family: the text would be in the fallback font.
    expect(latin?.familia).toBeUndefined();
    expect(ext?.familia).toBe(latin?.nome);
  });

  it('whose name no other call has: the browser would mix them', () => {
    expect(new Set(todas.map((c) => c.nome)).size).toBe(todas.length);
  });

  it('and the screens get its variable: the app and the landing from FONTES, the panel from the <html>', () => {
    const doApp = chamadas('app/_visual/fontes.ts').filter((c) => c.variavel).map((c) => `\${${c.nome}.variable}`);
    expect(readFileSync(path.join(SRC, 'app/_visual/fontes.ts'), 'utf8')).toContain(`export const FONTES = \`${doApp.join(' ')}\`;`);
    expect(readFileSync(path.join(SRC, 'app/layout.tsx'), 'utf8')).toContain('className={azeretMono.variable}');
  });
});

describe('the fallback font, while a face loads and for what it does not have', () => {
  const css = () => readFileSync(path.join(__dirname, 'reservas.css'), 'utf8');
  const latinas = [...chamadas('app/_visual/fontes.ts'), ...chamadas('app/layout.tsx')].filter((c) => c.variavel);

  // The numbers Next had for the same fonts from Google. It works out others
  // from the files, and with them the text changes: even with the fonts
  // loaded, the "→" of the landing is not in them and is in the fallback.
  it.each([
    ['--l-instrument', '94.42%', '24.33%', '102.74%'],
    ['--l-schibsted', '93.46%', '24.67%', '104.49%'],
    ['--l-jetbrains', '75.79%', '22.29%', '134.59%'],
    ['--mono-carregada', '64.26%', '15.77%', '145.81%'],
  ])('%s: the one it always had', (variavel, ascent, descent, tamanho) => {
    const latin = latinas.find((c) => c.variavel === variavel);
    expect(latin).toMatchObject({ ajuste: 'false', reserva: `${latin?.nome} Reserva` });
    const regra = css().split('@font-face').find((r) => r.includes(`font-family: '${latin?.reserva}'`));
    expect(regra).toContain("src: local('Arial');");
    expect(regra).toContain(`ascent-override: ${ascent};`);
    expect(regra).toContain(`descent-override: ${descent};`);
    expect(regra).toContain('line-gap-override: 0%;');
    expect(regra).toContain(`size-adjust: ${tamanho};`);
  });

  it('is on every page', () => {
    expect(readFileSync(path.join(SRC, 'app/layout.tsx'), 'utf8')).toContain("import '@/fontes/reservas.css';");
  });
});
