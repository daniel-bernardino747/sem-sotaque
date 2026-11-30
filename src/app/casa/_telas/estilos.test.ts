// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { expect, it } from 'vitest';

/**
 * The `clio-` classes with a rule of their own (`.clio-app .class`, with or
 * without more after it). A screen may change the frame's `.clio-tela`, so
 * those selectors do not count.
 */
function classesComRegra(css: string): Set<string> {
  // Without comments, and without what is in parentheses: a comma inside `:is()` does not part two selectors.
  const semParenteses = (x: string): string => (/\([^()]*\)/.test(x) ? semParenteses(x.replace(/\([^()]*\)/g, '')) : x);
  const limpo = semParenteses(css.replace(/\/\*[\s\S]*?\*\//g, ''));
  const seletores = [...limpo.matchAll(/([^{}]+)\{/g)].flatMap((m) => m[1].split(',')).map((s) => s.trim());
  return new Set(
    seletores.filter((s) => !s.includes('.clio-tela')).flatMap((s) => /^\.clio-app \.(clio-[\w-]+)/.exec(s)?.[1] ?? []),
  );
}

it('no class of a screen has its own rule in two files: together, one would change the other', () => {
  const arquivos = readdirSync(__dirname).filter((arquivo) => arquivo.endsWith('.css'));
  expect(arquivos).toEqual(expect.arrayContaining(['conversa.css', 'curriculo.css', 'vagas.css', 'zoom.css']));

  const onde = new Map<string, string[]>();
  for (const arquivo of arquivos) {
    const classes = classesComRegra(readFileSync(path.join(__dirname, arquivo), 'utf8'));
    expect(classes.size, arquivo).toBeGreaterThan(0);
    for (const classe of classes) onde.set(classe, [...(onde.get(classe) ?? []), arquivo]);
  }
  expect([...onde].filter(([, em]) => em.length > 1)).toEqual([]);
});
