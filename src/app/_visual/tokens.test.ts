// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

const css = readFileSync(path.join(__dirname, 'tokens.css'), 'utf8');

/** The colour a token is set to, as [r, g, b] from 0 to 1. */
function cor(token: string): number[] {
  const hex = new RegExp(`--${token}: *#([0-9a-f]{6})`, 'i').exec(css)?.[1];
  if (!hex) throw new Error(`no colour for --${token}`);
  return [0, 2, 4].map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255);
}

/** WCAG's relative luminance and contrast. */
const luz = (c: number[]) => {
  const [r, g, b] = c.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
function contraste(a: string, b: string): number {
  const [clara, escura] = [luz(cor(a)), luz(cor(b))].sort((x, y) => y - x);
  return (clara + 0.05) / (escura + 0.05);
}

describe('the tokens of the app and the landing', () => {
  it.each(['surface', 'surface-2', 'bg'])('the border of a field or a button reaches 3:1 on --%s', (fundo) => {
    expect(contraste('control', fundo)).toBeGreaterThanOrEqual(3);
  });

  it.each([
    ['ink', 'bg'],
    ['muted', 'surface'],
    ['muted', 'bg'],
    ['muted', 'surface-2'],
    ['accent', 'surface'],
    ['accent', 'bg'],
    ['accent', 'accent-soft'],
    ['surface', 'accent'],
    ['surface', 'accent-hover'],
    ['ink', 'hit'],
    ['reject', 'surface'],
    ['reject', 'bg'],
    ['reject', 'reject-soft'],
    ['surface', 'reject'],
  ])('--%s on --%s is AA text', (texto, fundo) => {
    expect(contraste(texto, fundo)).toBeGreaterThanOrEqual(4.5);
  });

  it('are plain variables: nothing in the file paints a page', () => {
    const regras = css.replace(/\/\*[\s\S]*?\*\//g, '');
    expect([...regras.matchAll(/([^{}]+)\{/g)].map((m) => m[1].trim())).toEqual(['.clio-base']);
  });
});

describe('the components and the new frame', () => {
  it.each(['componentes.css', 'moldura.css'])('%s reaches only what is inside a `clio-` class, never an old screen', (arquivo) => {
    const regras = readFileSync(path.join(__dirname, arquivo), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const seletores = [...regras.matchAll(/([^{}]+)\{/g)].map((m) => m[1].trim()).filter((s) => !s.startsWith('@media'));
    expect(seletores.length).toBeGreaterThan(20);
    expect(seletores.filter((s) => !/^(\.clio-(base|app|conversando)|(html|body):has\(\.clio-app\))/.test(s))).toEqual([]);
  });
});
