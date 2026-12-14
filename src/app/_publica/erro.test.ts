// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';

import type { Lingua } from '@/lingua';
import { ProvedorDaLingua } from '@/lingua/cliente';

import DeuErradoNaCasa from '../casa/error';
import DeuErrado from '../error';
import DeuErradoNoTodo from '../global-error';

// The error's button asks the router for the page again.
vi.mock('next/navigation', async (original) => ({ ...(await original<object>()), useRouter: () => ({ refresh() {} }) }));

/** What was sent is saved: no error screen can know it. */
const PROMESSA = /guardad|salv[ao]|\bsaved\b/i;

/** Any error gets these words, even with the database down: they promise nothing the app has not checked. */
it.each<[Lingua, string]>([
  ['pt', 'Tente abrir de novo; se continuar, volte daqui a pouco.'],
  ['en', 'Try opening it again; if it keeps happening, come back in a little while.'],
])('the error of a screen only says what to do (%s)', (lingua, texto) => {
  const tela = createElement(DeuErrado, { error: new Error('invented'), reset: () => {} });
  const html = renderToStaticMarkup(createElement(ProvedorDaLingua, { lingua, children: tela }));
  expect(html).toContain(`<p>${texto}</p>`);
  expect(html).not.toMatch(PROMESSA);
});

it('so does the general error', () => {
  const html = renderToStaticMarkup(createElement(DeuErradoNoTodo, { error: new Error('invented') }));
  expect(html).toContain('<p>Recarregue a página daqui a pouco.</p>');
  expect(html).not.toMatch(PROMESSA);
});

it('the error of a screen of /casa is the same, inside its layout, which keeps the texts not saved', () => {
  expect(DeuErradoNaCasa).toBe(DeuErrado);
});
