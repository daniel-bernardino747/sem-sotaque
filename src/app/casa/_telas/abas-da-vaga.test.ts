// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { Children, isValidElement, type KeyboardEvent, type ReactElement, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/** React's state, kept here: each draw reads it, and each key changes it. */
let aberta: string | undefined;
vi.mock('react', async (original) => ({
  ...(await original<typeof import('react')>()),
  useState: (inicial: string) => [aberta ?? inicial, (nova: string) => (aberta = nova)],
  useRef: (inicial: unknown) => ({ current: inicial }),
}));

const { abaDaTecla, AbasDaVaga } = await import('./abas-da-vaga');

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

describe('a key on a tab', () => {
  type Props = {
    id: string;
    role?: string;
    hidden?: boolean;
    tabIndex: number;
    children?: ReactNode;
    ref: (botao: unknown) => void;
    onClick: () => void;
    onKeyDown: (evento: KeyboardEvent) => void;
  };
  const focar = vi.fn();
  const impedir = vi.fn();
  beforeEach(() => {
    aberta = undefined;
    vi.clearAllMocks();
  });

  /** The tabs as drawn now, with a button in each place that says when it gets the focus. */
  function desenhar() {
    const raiz = AbasDaVaga({
      rotulo: 'Esta vaga',
      inicial: 'curriculo',
      abas: [
        { id: 'curriculo', titulo: 'Currículo', painel: null },
        { id: 'pede', titulo: 'O que a vaga pede', painel: null },
      ],
    });
    const filhos = (no: ReactElement<Props>) => Children.toArray(no.props.children).filter((f) => isValidElement<Props>(f)).map((f) => f.props);
    const [lista, ...paineis] = filhos(raiz as ReactElement<Props>);
    const botoes = Children.toArray(lista.children).filter((f) => isValidElement<Props>(f)).map((f) => f.props);
    for (const b of botoes) b.ref({ focus: () => focar(b.id) });
    return { botoes, visivel: paineis.filter((x) => !x.hidden).map((x) => x.id), parada: botoes.filter((b) => b.tabIndex === 0).map((b) => b.id) };
  }
  const teclar = (aba: number, key: string, com: Partial<KeyboardEvent> = {}) =>
    desenhar().botoes[aba].onKeyDown({ key, preventDefault: impedir, ...com } as KeyboardEvent);

  it.each([
    ['ArrowRight', 0, 'pede'],
    ['ArrowLeft', 0, 'pede'],
    ['End', 0, 'pede'],
    ['Home', 1, 'curriculo'],
    ['ArrowRight', 1, 'curriculo'],
  ])('%s on tab %i opens "%s", with the focus and the one stop of Tab on it, and the page does not move', (tecla, aba, destino) => {
    aberta = ['curriculo', 'pede'][aba];
    teclar(aba, tecla);
    expect(focar.mock.calls).toEqual([[`aba-${destino}`]]);
    expect(impedir).toHaveBeenCalledTimes(1);
    expect(desenhar()).toMatchObject({ visivel: [`painel-${destino}`], parada: [`aba-${destino}`] });
  });

  it.each(['altKey', 'ctrlKey', 'metaKey', 'shiftKey'])('with %s, it is the browser\'s', (mod) => {
    teclar(0, 'ArrowRight', { [mod]: true });
    expect(focar).not.toHaveBeenCalled();
    expect(impedir).not.toHaveBeenCalled();
    expect(desenhar().visivel).toEqual(['painel-curriculo']);
  });

  it('that is not for the tabs is left alone, and a click opens its tab', () => {
    teclar(0, 'ArrowDown');
    expect(impedir).not.toHaveBeenCalled();
    desenhar().botoes[1].onClick();
    expect(desenhar().visivel).toEqual(['painel-pede']);
  });
});
