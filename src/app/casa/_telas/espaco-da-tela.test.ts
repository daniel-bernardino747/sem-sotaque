// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';

import { espacoApertado } from './espaco-da-tela';

describe('the room left on the screen', () => {
  it.each([
    ['a phone, with the keyboard closed', { height: 640, offsetTop: 0, scale: 1 }, 640, null],
    ['only the browser bar over the page', { height: 660, offsetTop: 0, scale: 1 }, 740, null],
    ['Android: the keyboard shrinks the page', { height: 300, offsetTop: 0, scale: 1 }, 300, { altura: 300, teclado: 0, topo: 0 }],
    ['iOS: the keyboard covers it', { height: 330, offsetTop: 0, scale: 1 }, 660, { altura: 330, teclado: 330, topo: 0 }],
    ['iOS, with the page pushed up', { height: 330, offsetTop: 130, scale: 1 }, 660, { altura: 330, teclado: 200, topo: 130 }],
    ['iOS, pushed up all the way', { height: 330, offsetTop: 330, scale: 1 }, 660, { altura: 330, teclado: 0, topo: 330 }],
    ['iOS, on a tall phone', { height: 560, offsetTop: 0, scale: 1 }, 850, { altura: 560, teclado: 290, topo: 0 }],
    ['zoomed in with two fingers', { height: 320, offsetTop: 100, scale: 2 }, 640, null],
  ])('%s', (_quando, visivel, pagina, espaco) => {
    expect(espacoApertado(visivel, pagina)).toEqual(espaco);
  });
});
