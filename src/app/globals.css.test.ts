// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

const ler = (...partes: string[]) => readFileSync(path.join(__dirname, ...partes), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const css = ler('globals.css');
const painel = readdirSync(path.join(__dirname, 'admin'), { recursive: true, encoding: 'utf8' })
  .filter((a) => a.endsWith('.tsx'))
  .map((a) => ler('admin', a))
  .join('\n');

/**
 * The panel keeps its own look (V16), and globals.css is what it stands on.
 * Its rules on bare elements reach every page, so the app and the landing
 * undo them; its classes must reach nothing but the panel.
 */
describe('globals.css has only what the panel uses', () => {
  it('each class is one the panel writes', () => {
    const seletores = [...css.matchAll(/([^{}]+)\{/g)].map((m) => m[1]).join(' ');
    const classes = [...new Set([...seletores.matchAll(/\.([a-z][\w-]*)/gi)].map((m) => m[1]))];
    // What the JSX writes: `className="…"`, or the strings of a `className={…}`.
    const escritas = new Set([...painel.matchAll(/className=("[^"]*"|\{[^\n]*\})/g)].flatMap((m) => m[1].split(/[^\w-]+/)));
    expect(classes.length).toBeGreaterThan(5);
    expect(classes.filter((c) => !escritas.has(c))).toEqual([]);
  });

  it('each variable and each animation is used, here or in the panel', () => {
    const tudo = css + ler('admin', 'painel.css');
    const variaveis = [...css.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]);
    const animacoes = [...css.matchAll(/@keyframes ([\w-]+)/g)].map((m) => m[1]);
    expect(variaveis.length).toBeGreaterThan(5);
    expect(variaveis.filter((v) => !new RegExp(`var\\(${v}[,)]`).test(tudo))).toEqual([]);
    expect(animacoes.filter((a) => !new RegExp(`animation:\\s*${a}\\b`).test(tudo))).toEqual([]);
  });
});
