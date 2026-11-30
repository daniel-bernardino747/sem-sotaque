// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { createElement } from 'react';
import { prerender } from 'react-dom/static';
import { expect, it, vi } from 'vitest';

import { TEXTOS_DE_APAGAR } from '../_textos/apagar';

// Every confirmation as after the first tap: its state starts as false.
vi.mock('react', async (original) => ({
  ...(await original<typeof import('react')>()),
  useState: () => [true, () => {}],
}));

const { ApagarDados } = await import('./apagar-dados');

const botao = (key: string) =>
  createElement(ApagarDados, { key, apagar: async () => ({ erro: false }), cancelaAssinatura: false, comConta: true, visual: 'novo' });

it('with two of them on a page, as at the Conta, each confirmation has its own title, and no id repeats', async () => {
  const { prelude } = await prerender(createElement('div', null, botao('tela'), botao('rodape')));
  const html = await new Response(prelude).text();

  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  expect(new Set(ids).size).toBe(ids.length);

  const confirmacoes = html.match(/<form[\s\S]*?<\/form>/g) ?? [];
  expect(confirmacoes).toHaveLength(2);
  for (const confirmacao of confirmacoes) {
    expect(confirmacao).toContain('role="alertdialog"');
    const titulo = /aria-labelledby="([^"]+)"/.exec(confirmacao)![1];
    expect(confirmacao).toContain(`<p id="${titulo}"><strong>${TEXTOS_DE_APAGAR.pt.titulo}</strong>`);
  }
});
