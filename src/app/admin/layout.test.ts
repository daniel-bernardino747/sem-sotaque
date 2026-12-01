// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { ProvedorDaLingua } from '@/lingua/cliente';

import DeuErradoNoPainel from './error';
import LayoutDoPainel, { viewport } from './layout';

// The error's button asks the router for the page again.
vi.mock('next/navigation', async (original) => ({ ...(await original<object>()), useRouter: () => ({ refresh() {} }) }));

describe('the panel has neither the look of the app nor English (V16)', () => {
  it('is marked as Portuguese on its own', () => {
    const html = renderToStaticMarkup(createElement(LayoutDoPainel, null, 'o painel'));
    expect(html).toBe('<div class="painel" lang="pt-BR">o painel</div>');
  });

  it('keeps its dark browser bar', () => {
    expect(viewport).toEqual({ themeColor: '#1c3d8f', colorScheme: 'dark' });
  });

  it('when one of its screens breaks, stays as it is, and shows nothing of the error', () => {
    const erro = Object.assign(new Error('relato inventado da Padaria'), { digest: 'digest-4815' });
    const html = renderToStaticMarkup(
      createElement(ProvedorDaLingua, {
        lingua: 'en',
        children: createElement(DeuErradoNoPainel, { error: erro, reset: () => {} }) as ReactNode,
      }),
    );
    expect(html).toContain('<h1>Algo deu errado nesta tela</h1>');
    expect(html).not.toMatch(/clio-|Padaria|digest-4815/);
  });
});
