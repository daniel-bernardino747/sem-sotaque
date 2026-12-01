// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { ReactElement, ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// The two screens that send a request of their own, run without a browser:
// the state only says what it was set to, and an effect runs when the test asks.
const react = vi.hoisted(() => ({ efeitos: [] as (() => unknown)[], gravado: [] as unknown[], inicial: [] as unknown[] }));
vi.mock('react', async (original) => ({
  ...(await original<object>()),
  useState: (inicial: unknown) => [react.inicial.length ? react.inicial.shift() : inicial, (v: unknown) => react.gravado.push(v)],
  useRef: (inicial: unknown) => ({ current: inicial }),
  useEffect: (efeito: () => unknown) => react.efeitos.push(efeito),
}));

const { Chat } = await import('./chat');
const { SaidaDaSecao } = await import('./fim');

const PAGINA = '11111111-1111-4111-8111-111111111111';
const OPCAO = { id: '22222222-2222-4222-8222-222222222222', rotulo: 'O frete' };

beforeEach(() => {
  react.efeitos = [];
  react.gravado = [];
  react.inicial = [];
});
afterEach(() => vi.unstubAllGlobals());

/** Every element a screen draws, without opening its components. */
function elementos(no: ReactNode): ReactElement<Record<string, unknown>>[] {
  if (Array.isArray(no)) return no.flatMap(elementos);
  if (typeof no !== 'object' || no === null || !('props' in no)) return [];
  const el = no as ReactElement<Record<string, unknown>>;
  return [el, ...elementos(el.props.children as ReactNode)];
}

function abrirChat(mudar: Partial<Parameters<typeof Chat>[0]> = {}) {
  return elementos(
    Chat({
      daPagina: PAGINA,
      endereco: '/casa/chat',
      inicial: [{ id: 'm1', papel: 'assistente', texto: 'Quantos pedidos por dia?' }],
      progressoInicial: { cobertura: 10, total: 2, fechadas: 1 } as never,
      opcoesIniciais: [OPCAO] as never,
      repetir: null,
      continuarAoAbrir: false,
      terminar: async () => {},
      retomada: false,
      casa: '/casa',
      curriculo: '/casa/curriculo',
      ...mudar,
    }),
  );
}

const texto = (el: ReactElement<Record<string, unknown>>) => String(el.props.children).trim();

describe('the chat', () => {
  const pedidos: [string, { body: string }][] = [];
  const recarregar = vi.fn();
  beforeEach(() => {
    pedidos.length = 0;
    recarregar.mockClear();
    vi.stubGlobal('window', { location: { reload: recarregar } });
    vi.stubGlobal('fetch', async (url: string, opcoes: { body: string }) => {
      pedidos.push([url, opcoes]);
      return new Response(null, { status: 403 });
    });
  });

  const TURNOS: [string, object, () => unknown][] = [
    ['as it opens', { tipo: 'continuar' }, () => {
      abrirChat({ continuarAoAbrir: true });
      return react.efeitos[0]();
    }],
    ['an answer', { tipo: 'resposta', texto: 'Uns 10.' }, () => {
      react.inicial = [[], null, 'Uns 10.'];
      const form = abrirChat({ opcoesIniciais: [] }).find((e) => e.props.onSubmit);
      return (form?.props.onSubmit as () => void)();
    }],
    ['"Pular esta"', { tipo: 'pular' }, () => {
      const botao = abrirChat().find((e) => e.type === 'button' && texto(e) === 'Pular esta');
      return (botao?.props.onClick as () => void)();
    }],
    ['a pending subject', { tipo: 'escolher', id: OPCAO.id }, () => {
      const botao = abrirChat().find((e) => e.type === 'button' && texto(e) === OPCAO.rotulo);
      return (botao?.props.onClick as () => void)();
    }],
    ['"Tentar de novo"', { tipo: 'continuar', deNovo: true }, () => {
      react.inicial = [[], null, '', { cobertura: 0 }, [], 'Não consegui continuar agora.'];
      const botao = abrirChat().find((e) => e.type === 'button' && texto(e) === 'Tentar de novo');
      return (botao?.props.onClick as () => void)();
    }],
  ];

  it.each(TURNOS)('%s: sends the session of its page in the body', async (_nome, turno, fazer) => {
    fazer();
    await vi.waitFor(() => expect(pedidos).toHaveLength(1));
    expect(pedidos[0][0]).toBe('/casa/chat');
    expect(JSON.parse(pedidos[0][1].body)).toEqual({ ...turno, daPagina: PAGINA });
  });

  it('on a 403 shows the error it already has, and stays on its page', async () => {
    const botao = abrirChat().find((e) => e.type === 'button' && texto(e) === 'Pular esta');
    (botao?.props.onClick as () => void)();
    await vi.waitFor(() => expect(react.gravado).toContain('Não consegui continuar agora.'));
    expect(recarregar).not.toHaveBeenCalled();
    expect(pedidos).toHaveLength(1);
  });
});

describe('leaving the end section', () => {
  it('sends the session of its page in the body of the beacon, never in the URL', () => {
    const ouvintes = new Map<string, () => void>();
    const sendBeacon = vi.fn((_url: string, _corpo?: unknown) => true);
    let mostrar: (entradas: { isIntersecting: boolean }[]) => void = () => {};
    vi.stubGlobal('document', { getElementById: () => ({}), addEventListener: () => {} });
    vi.stubGlobal('window', { addEventListener: (nome: string, f: () => void) => ouvintes.set(nome, f) });
    vi.stubGlobal('navigator', { sendBeacon });
    vi.stubGlobal('IntersectionObserver', function (this: object, ver: typeof mostrar) {
      mostrar = ver;
      Object.assign(this, { observe: () => {}, disconnect: () => {} });
    });

    SaidaDaSecao({ alvo: 'fim', url: '/casa/fim', daPagina: PAGINA });
    react.efeitos[0]();
    mostrar([{ isIntersecting: true }]);
    ouvintes.get('pagehide')!();

    // A string goes as text/plain, which needs no CORS preflight.
    expect(sendBeacon.mock.calls).toEqual([['/casa/fim', JSON.stringify({ daPagina: PAGINA })]]);
  });
});
