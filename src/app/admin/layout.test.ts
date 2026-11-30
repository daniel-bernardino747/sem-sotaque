// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';

import LayoutDoPainel from './layout';

it('the panel is marked as Portuguese on its own, and does not take the new look (V16)', () => {
  const html = renderToStaticMarkup(createElement(LayoutDoPainel, null, 'o painel'));
  expect(html).toBe('<div class="painel" lang="pt-BR">o painel</div>');
});
