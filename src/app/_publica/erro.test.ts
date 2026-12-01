// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';

import { type Lingua } from '@/lingua';
import { ProvedorDaLingua } from '@/lingua/cliente';

import DeuErrado from '../error';
import DeuErradoNoTodo from '../global-error';

/** Any error gets these words, even with the database down: they promise nothing the app has not checked. */
it.each<[Lingua, string]>([
  ['pt', 'Tente abrir de novo; se continuar, volte daqui a pouco.'],
  ['en', 'Try opening it again; if it keeps happening, come back in a little while.'],
])('the error of a screen only says what to do (%s)', (lingua, texto) => {
  const tela = createElement(DeuErrado, { error: new Error('invented'), reset: () => {} });
  expect(renderToStaticMarkup(createElement(ProvedorDaLingua, { lingua, children: tela }))).toContain(`<p>${texto}</p>`);
});

it('so does the general error', () => {
  expect(renderToStaticMarkup(createElement(DeuErradoNoTodo, { error: new Error('invented') }))).toContain(
    '<p>Recarregue a página daqui a pouco.</p>',
  );
});
