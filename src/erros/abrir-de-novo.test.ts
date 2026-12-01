// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { Children, isValidElement, type ComponentType, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/** What a press did, in order. */
let feito: string[] = [];
vi.mock('react', async (original) => ({
  ...(await original<typeof import('react')>()),
  useEffect: () => {},
  startTransition: (mudar: () => void) => {
    feito.push('transition {');
    mudar();
    feito.push('}');
  },
}));
vi.mock('next/navigation', async (original) => ({
  ...(await original<object>()),
  useRouter: () => ({ refresh: () => feito.push('refresh') }),
}));
vi.mock('@/lingua/cliente', () => ({ useLingua: () => 'pt' }));

type Tela = ComponentType<{ error: Error; reset: () => void }>;
const { default: DoApp } = await import('@/app/error');
const { default: DoPainel } = await import('@/app/admin/error');

beforeEach(() => {
  feito = [];
});

/** What the button with this text does when pressed, without a DOM. */
function aoApertar(no: ReactNode, texto: string): (() => void) | undefined {
  for (const filho of Children.toArray(no)) {
    if (!isValidElement<{ children?: ReactNode; onClick?: () => void }>(filho)) continue;
    if (filho.type === 'button' && filho.props.children === texto) return filho.props.onClick;
    const achou = aoApertar(filho.props.children, texto);
    if (achou) return achou;
  }
}

describe('"Abrir de novo"', () => {
  it.each<[string, Tela]>([
    ['the app', DoApp],
    ['the panel', DoPainel],
  ])('in %s, asks the server again and clears the error in one transition: alone, reset() shows the same failure', (_onde, tela) => {
    const desenhar = tela as (props: { error: Error; reset: () => void }) => ReactNode;
    aoApertar(desenhar({ error: new Error('inventado'), reset: () => feito.push('reset') }), 'Abrir de novo')!();
    expect(feito).toEqual(['transition {', 'refresh', 'reset', '}']);
  });
});
