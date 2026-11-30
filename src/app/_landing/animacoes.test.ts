// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { createElement, Fragment } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { comNumeros } from './animacoes';
import { TEXTOS } from './textos';

const html = (...args: Parameters<typeof comNumeros>) => renderToStaticMarkup(createElement(Fragment, null, comNumeros(...args)));

describe('the numbers of the animations (V13)', () => {
  it('marks an estimate and a stated number, each with its own mark, lit with the rest of the phase', () => {
    expect(html('~30 calls a week', true)).toBe('<span class="c-estimado an-num on">~30</span> calls a week');
    expect(html('zero duplicate charges', true, 'zero')).toBe('<span class="c-afirmado an-num on">zero</span> duplicate charges');
    expect(html('~30 calls a week', false)).toBe('<span class="c-estimado an-num">~30</span> calls a week');
    expect(html('no number here', true)).toBe('no number here');
  });

  it.each(['pt', 'en'] as const)('marks what Rodrigo stated in the practice, in %s', (lingua) => {
    const [, tecnica] = TEXTOS[lingua].emBreve.treino.voltas;
    expect(html(tecnica.star[3], true, tecnica.afirmado)).toContain('<span class="c-afirmado an-num on">zero</span>');
  });
});
