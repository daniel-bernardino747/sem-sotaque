// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';

import { espacoApertado, rolaSozinho } from './espaco-da-tela';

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

describe('whether the chat scrolls to its end by itself', () => {
  it.each([
    ['no confirmation open at the foot', { topoDaConfirmacao: null, altura: 640, focoNaConversa: false }, true],
    ['reading the confirmation', { topoDaConfirmacao: 296, altura: 640, focoNaConversa: false }, false],
    ['the confirmation open, and back at the field', { topoDaConfirmacao: 296, altura: 640, focoNaConversa: true }, true],
    ['the confirmation left open, below what is visible', { topoDaConfirmacao: 640, altura: 640, focoNaConversa: false }, true],
  ])('%s', (_quando, onde, rola) => {
    expect(rolaSozinho(onde)).toBe(rola);
  });
});
