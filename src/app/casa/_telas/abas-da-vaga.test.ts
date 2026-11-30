// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { expect, it } from 'vitest';

import { abaDaTecla } from './abas-da-vaga';

it.each([
  ['ArrowRight', 0, 1],
  ['ArrowRight', 1, 0],
  ['ArrowLeft', 1, 0],
  ['ArrowLeft', 0, 1],
  ['Home', 1, 0],
  ['Home', 0, 0],
  ['End', 0, 1],
  ['End', 1, 1],
])('%s on tab %i goes to tab %i', (tecla, atual, proxima) => {
  expect(abaDaTecla(tecla, atual, 2)).toBe(proxima);
});

it.each(['Tab', 'Enter', ' ', 'ArrowDown', 'ArrowUp', 'a'])('%j is not for the tabs: the browser keeps it', (tecla) => {
  expect(abaDaTecla(tecla, 0, 2)).toBeNull();
});
