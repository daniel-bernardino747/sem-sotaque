// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

const ler = (...partes: string[]) => readFileSync(path.join(__dirname, ...partes), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const css = ler('globals.css');
const telas = readdirSync(__dirname, { recursive: true, encoding: 'utf8' }).filter((a) => a.endsWith('.tsx'));
const doPainel = (arquivo: string) => arquivo.startsWith('admin');

/** The classes a file writes: `className="…"`, and the strings of a `className={…}`, in a template too. */
function escritas(arquivo: string): string[] {
  return [...ler(arquivo).matchAll(/className=(?:"([^"]*)"|\{((?:[^{}]|\{[^{}]*\})*)\})/g)]
    .flatMap(([, texto, expressao]) => texto ?? [...expressao.matchAll(/'([^']*)'|"([^"]*)"|`([^`]*)`/g)].map((m) => m[1] ?? m[2] ?? m[3]))
    // The strings inside a template's `${…}` count too.
    .flatMap((t) => [t, ...[...t.matchAll(/'([^']*)'/g)].map((m) => m[1])])
    .flatMap((t) => t.split(/[^\w-]+/))
    .filter(Boolean);
}

const seletores = [...css.matchAll(/([^{}]+)\{/g)].map((m) => m[1]).join(' ');
const classes = [...new Set([...seletores.matchAll(/\.([a-z][\w-]*)/gi)].map((m) => m[1]))];

/**
 * The panel keeps its own look (V16), and globals.css is what it stands on.
 * Its rules on bare elements reach every page, so the app and the landing
 * undo them; its classes must reach nothing but the panel.
 */
describe('globals.css has only what the panel uses', () => {
  it('each class is one the panel writes', () => {
    const doAdmin = new Set(telas.filter(doPainel).flatMap(escritas));
    expect(classes.length).toBeGreaterThan(5);
    expect(classes.filter((c) => !doAdmin.has(c))).toEqual([]);
  });

  it('and no other screen writes it, even in a class of its own: the rule would reach it too', () => {
    // In a template inside a template: the old `.casa` moved these of the landing.
    expect(escritas(path.join('_landing', 'animacoes.tsx'))).toContain('casa');
    const outras = telas.filter((a) => !doPainel(a)).map((a) => ({ a, escreve: new Set(escritas(a)) }));
    expect(outras.length).toBeGreaterThan(20);
    expect(outras.flatMap(({ a, escreve }) => classes.filter((c) => escreve.has(c)).map((c) => `${a}: ${c}`))).toEqual([]);
  });

  it('each bare element it styles for the panel is one the panel can show', () => {
    expect(seletores).not.toMatch(/(^|[\s,])footer\b|::placeholder/);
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
