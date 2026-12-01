// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

/**
 * The screens that send a request of their own, and a page drawn again in
 * place, on React itself: the real layout, frame, pages and route, over a
 * document that only keeps what React puts in it.
 */
import { randomUUID } from 'node:crypto';

import { eq } from 'drizzle-orm';
import { act, cloneElement, createElement, isValidElement, type ComponentProps, type ReactElement, type ReactNode } from 'react';
import { afterAll, afterEach, beforeEach, describe, expect, inject, it, vi } from 'vitest';

import { assinarConta } from '@/assinatura/falso';
import { planoVazio } from '@/avaliador';
import { entrar, gravarPlano, mensagensDaSessao, registrarConsentimento, registrarMensagem, sessaoDaConta } from '@/db';
import { db, fecharDb } from '@/db/client';
import * as t from '@/db/schema';
import type { Lingua } from '@/lingua';

/** The browser's cookies, as `next/headers` would read them in a request. */
const navegador = new Map<string, string>();
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (nome: string) => (navegador.has(nome) ? { name: nome, value: navegador.get(nome) } : undefined),
  }),
}));
vi.mock('next/server', async (original) => ({ ...(await original<object>()), connection: async () => {} }));
const refresh = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', async (original) => {
  const rota = { refresh };
  return { ...(await original<object>()), useRouter: () => rota };
});
const turno = vi.hoisted(() => vi.fn(async () => Promise.reject(new Error('no model in this test'))));
vi.mock('@/interrogatorio/turno', async (original) => ({ ...(await original<object>()), turno }));

const { COOKIE_CONTA } = await import('@/conta/acesso');
const { COOKIE_LINGUA } = await import('@/lingua/servidor');
const { ProvedorDaLingua } = await import('@/lingua/cliente');
const { default: LayoutDaCasa } = await import('../layout');
const { default: PaginaDaConversa } = await import('../conversa/page');
const { POST } = await import('../chat/route');
const { TEXTOS_DA_CONVERSA } = await import('../_textos/conversa');
const { Chat } = await import('./chat');
const { SaidaDaSecao } = await import('./fim');

// ---- the document ----------------------------------------------------------

type Ouvinte = (evento: object) => void;

/** Who hears what: React, and the screens themselves. */
class Alvo {
  ouvintes = new Map<string, Set<Ouvinte>>();
  addEventListener(nome: string, ouvinte: Ouvinte) {
    if (!this.ouvintes.has(nome)) this.ouvintes.set(nome, new Set());
    this.ouvintes.get(nome)!.add(ouvinte);
  }
  removeEventListener(nome: string, ouvinte: Ouvinte) {
    this.ouvintes.get(nome)?.delete(ouvinte);
  }
  avisar(nome: string) {
    for (const ouvinte of [...(this.ouvintes.get(nome) ?? [])]) ouvinte({ type: nome, target: this });
  }
}

class No extends Alvo {
  childNodes: No[] = [];
  parentNode: No | null = null;
  nodeValue: string | null = null;
  atributos = new Map<string, string>();
  style = { setProperty: () => {} };
  value = '';
  defaultValue = '';
  namespaceURI = 'http://www.w3.org/1999/xhtml';
  constructor(
    readonly nodeType: number,
    readonly nodeName: string,
    readonly ownerDocument: Documento,
  ) {
    super();
  }
  get tagName() {
    return this.nodeName;
  }
  get firstChild(): No | null {
    return this.childNodes[0] ?? null;
  }
  get lastChild(): No | null {
    return this.childNodes.at(-1) ?? null;
  }
  get nextSibling(): No | null {
    const irmaos = this.parentNode?.childNodes ?? [];
    return irmaos[irmaos.indexOf(this) + 1] ?? null;
  }
  get isConnected(): boolean {
    return this === this.ownerDocument.documentElement || Boolean(this.parentNode?.isConnected);
  }
  get textContent(): string {
    return this.nodeType === 3 ? (this.nodeValue ?? '') : this.childNodes.map((n) => n.textContent).join('');
  }
  set textContent(texto: string) {
    for (const filho of [...this.childNodes]) this.removeChild(filho);
    if (texto) this.appendChild(this.ownerDocument.createTextNode(texto));
  }
  appendChild(filho: No) {
    return this.insertBefore(filho, null);
  }
  insertBefore(filho: No, antes: No | null) {
    filho.parentNode?.removeChild(filho);
    this.childNodes.splice(antes ? this.childNodes.indexOf(antes) : this.childNodes.length, 0, filho);
    filho.parentNode = this;
    return filho;
  }
  removeChild(filho: No) {
    this.childNodes.splice(this.childNodes.indexOf(filho), 1);
    filho.parentNode = null;
    return filho;
  }
  contains(no: No | null): boolean {
    return no === this || (no?.parentNode ? this.contains(no.parentNode) : false);
  }
  setAttribute(nome: string, valor: unknown) {
    this.atributos.set(nome, String(valor));
  }
  removeAttribute(nome: string) {
    this.atributos.delete(nome);
  }
  hasAttribute(nome: string) {
    return this.atributos.has(nome);
  }
  getAttribute(nome: string) {
    return this.atributos.get(nome) ?? null;
  }
  getBoundingClientRect() {
    return { top: 0, bottom: 10 };
  }
  scrollIntoView() {}
  focus() {}
}

class Documento extends Alvo {
  nodeType = 9;
  nodeName = '#document';
  visibilityState = 'visible';
  defaultView: object | null = null;
  documentElement: No = new No(1, 'HTML', this);
  body: No = this.documentElement.appendChild(new No(1, 'BODY', this));
  activeElement: No = this.body;
  createElement(nome: string) {
    return new No(1, nome.toUpperCase(), this);
  }
  createElementNS(_ns: string, nome: string) {
    return new No(1, nome, this);
  }
  createTextNode(texto: string) {
    const no = new No(3, '#text', this);
    no.nodeValue = texto;
    return no;
  }
  getElementById(id: string) {
    return todos(this.body).find((n) => n.getAttribute('id') === id) ?? null;
  }
  /** The screens only look for whether the confirmation at the foot is open: it never holds anything back here. */
  querySelector() {
    return null;
  }
}

const todos = (no: No): No[] => [no, ...no.childNodes.flatMap(todos)];

const documento = new Documento();
const janela = Object.assign(new Alvo(), {
  document: documento,
  location: { pathname: '/casa/conversa' },
  innerHeight: 800,
  visualViewport: null,
  HTMLIFrameElement: class {},
});
documento.defaultView = janela;
vi.stubGlobal('window', janela);
vi.stubGlobal('document', documento);
vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
// Only now, since it asks for the document as it loads.
const { createRoot } = await import('react-dom/client');

/** What React gave an element, such as its `onClick`. */
function props(no: No): Record<string, unknown> {
  const chave = Object.keys(no).find((k) => k.startsWith('__reactProps$'));
  return (no as unknown as Record<string, Record<string, unknown>>)[chave!];
}

/** A tab: what is in it, and what a person does there. */
function abrirAba() {
  const raiz = documento.body.appendChild(documento.createElement('div'));
  const react = createRoot(raiz as unknown as Element);
  const achar = (qual: (no: No) => boolean, oQue: string) => {
    const no = todos(raiz).find(qual);
    if (!no) throw new Error(`there is no ${oQue}: ${raiz.textContent}`);
    return no;
  };
  const rotulo = (no: No) => no.getAttribute('aria-label') ?? no.textContent;
  const botao = (nome: string) => achar((n) => n.nodeName === 'BUTTON' && rotulo(n) === nome, nome);
  const campo = () => achar((n) => n.nodeName === 'TEXTAREA' && n.getAttribute('name') === 'resposta', 'field');
  const evento = { preventDefault: () => {} };
  return {
    desenhar: (no: ReactNode) => act(async () => react.render(no)),
    fechar: () => act(async () => react.unmount()),
    tem: (papel: string) => todos(raiz).some((n) => n.getAttribute('role') === papel),
    texto: () => raiz.textContent,
    /** Everything written on the screen, in the fields too. */
    tudo: () => todos(raiz).map((n) => (n.nodeName === 'TEXTAREA' ? n.value : (n.nodeValue ?? ''))).join('\n'),
    campo: () => campo().value,
    /** The texts shown as not saved. */
    guardados: () => todos(raiz).filter((n) => n.nodeName === 'TEXTAREA' && props(n).readOnly).map((n) => n.value),
    tocar: (nome: string) => act(async () => (props(botao(nome)).onClick as Ouvinte)(evento)),
    digitar: (texto: string) => act(async () => (props(campo()).onChange as Ouvinte)({ target: { value: texto } })),
    enviar: () =>
      act(async () => (props(achar((n) => n.nodeName === 'FORM' && Boolean(props(n).onSubmit), 'form')).onSubmit as Ouvinte)(evento)),
  };
}

// ---- the tests -------------------------------------------------------------

const semBanco = !inject('bancoDisponivel');
afterAll(async () => {
  vi.unstubAllGlobals();
  await fecharDb();
});

/** Each request a screen made, and who answers it. */
let pedidos: { endereco: string; corpo: Record<string, unknown> }[] = [];
let responder: (init: RequestInit) => Promise<Response>;
let emVoo: Promise<unknown>[] = [];
/** Waits for the route's answers, whole, and for the screen to show them. */
const chegar = () =>
  act(async () => {
    await Promise.all(emVoo);
    await new Promise((r) => setTimeout(r, 20));
  });
let aba: ReturnType<typeof abrirAba>;
beforeEach(() => {
  navegador.clear();
  refresh.mockClear();
  turno.mockClear();
  pedidos = [];
  emVoo = [];
  responder = async () => new Response(null, { status: 403 });
  vi.stubEnv('MODO', 'hospedado');
  vi.stubGlobal('fetch', async (endereco: string, init: RequestInit) => {
    pedidos.push({ endereco, corpo: JSON.parse(String(init.body)) });
    const resposta = responder(init).then(async (r) => new Response((await r.text()) || null, { status: r.status }));
    emVoo.push(resposta);
    return resposta;
  });
  // React's notes on this document, which has less than a browser's.
  vi.spyOn(console, 'error').mockImplementation(() => {});
  aba = abrirAba();
});
afterEach(async () => {
  await aba.fechar();
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

const PAGINA = '11111111-1111-4111-8111-111111111111';
const OPCAO = { id: '22222222-2222-4222-8222-222222222222', rotulo: 'O frete' };
const INICIAL = [{ id: 'm1', papel: 'assistente' as const, texto: 'Quantos pedidos por dia?' }];

describe.each(['pt', 'en'] as const)('the chat, in %s', (lingua) => {
  const textos = TEXTOS_DA_CONVERSA[lingua];
  const chat = (mudar: Partial<ComponentProps<typeof Chat>> = {}) =>
    createElement(
      ProvedorDaLingua,
      { lingua } as ComponentProps<typeof ProvedorDaLingua>,
      createElement(Chat, {
        conversa: `${PAGINA}/geral`,
        daPagina: PAGINA,
        endereco: '/casa/chat',
        inicial: INICIAL,
        progressoInicial: { cobertura: 10, total: 2, fechadas: 1 },
        opcoesIniciais: [],
        repetir: null,
        continuarAoAbrir: false,
        terminar: async () => {},
        retomada: false,
        casa: '/casa',
        curriculo: '/casa/curriculo',
        ...mudar,
      }),
    );

  const TURNOS: [string, object, () => Promise<unknown>][] = [
    ['as it opens', { tipo: 'continuar' }, () => aba.desenhar(chat({ continuarAoAbrir: true }))],
    [
      'an answer',
      { tipo: 'resposta', texto: 'Uns 10.' },
      async () => {
        await aba.desenhar(chat());
        await aba.digitar('Uns 10.');
        await aba.enviar();
      },
    ],
    [
      'skipping',
      { tipo: 'pular' },
      async () => {
        await aba.desenhar(chat());
        await aba.tocar(textos.pular);
      },
    ],
    [
      'a pending subject',
      { tipo: 'escolher', id: OPCAO.id },
      async () => {
        await aba.desenhar(chat({ opcoesIniciais: [OPCAO] as never }));
        await aba.tocar(OPCAO.rotulo);
      },
    ],
  ];

  it.each(TURNOS)('%s: sends the session of its page; on a 403 says the error, stays there and sends nothing else', async (_como, pedido, fazer) => {
    vi.useFakeTimers({ toFake: ['setTimeout'] });
    await fazer();
    expect(pedidos).toEqual([{ endereco: '/casa/chat', corpo: { ...pedido, daPagina: PAGINA } }]);
    // Neither a new reading of the page nor another turn comes later.
    await act(async () => vi.advanceTimersByTimeAsync(60_000));
    expect(aba.texto()).toContain(textos.erro);
    expect(pedidos).toHaveLength(1);
    expect(refresh).not.toHaveBeenCalled();

    // Only the person tries again, and what she wrote does not go again.
    await aba.tocar(textos.tentar);
    expect(pedidos.slice(1)).toEqual([{ endereco: '/casa/chat', corpo: { tipo: 'continuar', deNovo: true, daPagina: PAGINA } }]);
    expect(refresh).not.toHaveBeenCalled();
  });

  it('on a 403, the answer stays on the screen, and what is typed next stays in the field', async () => {
    await aba.desenhar(chat());
    await aba.digitar('Uns 10.');
    await aba.enviar();
    await aba.digitar('E no fim do ano, o dobro.');
    expect(aba.texto()).toContain('Uns 10.');
    expect(aba.campo()).toBe('E no fim do ano, o dobro.');
  });

  it('the turn that goes on by itself after a 409 says the session too', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout'] });
    responder = async () => new Response(null, { status: 409 });
    await aba.desenhar(chat());
    await aba.tocar(textos.pular);
    await act(async () => vi.advanceTimersByTimeAsync(1_000));
    expect(refresh).toHaveBeenCalledTimes(1);
    responder = async () => new Response(null, { status: 403 });
    // The page brings what it read: a question is owed.
    await aba.desenhar(chat({ inicial: [...INICIAL, { id: 'm2', papel: 'pessoa', texto: 'Uns 10.' }], continuarAoAbrir: true }));
    expect(pedidos.map((p) => p.corpo)).toEqual([
      { tipo: 'pular', daPagina: PAGINA },
      { tipo: 'continuar', daPagina: PAGINA },
    ]);
    await act(async () => vi.advanceTimersByTimeAsync(60_000));
    expect(pedidos).toHaveLength(2);
    expect(refresh).toHaveBeenCalledTimes(1);
  });
});

describe('leaving the end section', () => {
  it('sends the session of its page in the body of the beacon, never in the address', async () => {
    const sendBeacon = vi.fn((_url: string, _corpo?: unknown) => true);
    vi.stubGlobal('navigator', { sendBeacon });
    await aba.desenhar([
      createElement('section', { id: 'fim', key: 'fim' }),
      createElement(SaidaDaSecao, { alvo: 'fim', url: '/casa/fim', daPagina: PAGINA, key: 'saida' }),
    ]);
    janela.avisar('scroll');
    janela.avisar('pagehide');
    // A string goes as text/plain, which needs no CORS preflight.
    expect(sendBeacon.mock.calls).toEqual([['/casa/fim', JSON.stringify({ daPagina: PAGINA })]]);
  });
});

/**
 * A page as the browser gets it: the server components opened, with the key of
 * what each one draws, and the browser's still to run (one that uses a hook).
 */
async function paraONavegador(no: unknown): Promise<unknown> {
  const pronto = await no;
  if (Array.isArray(pronto)) return Promise.all(pronto.map(paraONavegador));
  if (typeof pronto !== 'object' || pronto === null) return pronto;
  if (!isValidElement(pronto)) {
    if (Object.getPrototypeOf(pronto) !== Object.prototype) return pronto;
    return Object.fromEntries(await Promise.all(Object.entries(pronto).map(async ([k, v]) => [k, await paraONavegador(v)])));
  }
  const el = pronto as ReactElement<{ children?: unknown }>;
  if (typeof el.type === 'function' && el.type !== ProvedorDaLingua) {
    let dentro: unknown;
    let doNavegador = false;
    try {
      dentro = await (el.type as (p: object) => unknown)(el.props);
    } catch (erro) {
      if (!/reading 'use[A-Z]|Invalid hook call/.test(String(erro))) throw erro;
      doNavegador = true;
    }
    if (!doNavegador) return paraONavegador(dentro);
  }
  const novas = (await paraONavegador({ ...el.props })) as { children?: ReactNode };
  // Spread, so that the children keep their places instead of needing keys.
  return Array.isArray(novas.children) ? cloneElement(el, novas, ...(novas.children as ReactNode[])) : cloneElement(el, novas);
}

/** An invented subscriber with a question waiting. */
async function pessoa(pergunta: string) {
  const r = await entrar({ provedor: 'github', idNoProvedor: `navegador-${randomUUID()}`, email: null, nome: 'Inventada' });
  if (r.tipo !== 'entrou') throw new Error(r.tipo);
  await assinarConta(r.conta.id);
  const { id } = (await sessaoDaConta(r.conta.id))!;
  await registrarConsentimento(id, 'v4');
  const [historia] = await db().insert(t.accomplishments).values({ sessaoId: id, tipo: 'engineering', enunciado: 'Fiz o painel' }).returning();
  await db().update(t.sessoes).set({ estado: 'interrogando' }).where(eq(t.sessoes.id, id));
  await gravarPlano(id, { ...planoVazio(), assunto: { tipo: 'accomplishment', id: historia.id, objetivo: [], desde: 0 } });
  await registrarMensagem(id, { papel: 'assistente', conteudo: pergunta });
  return { id, acesso: r.acesso };
}

describe.skipIf(semBanco).each([
  ['pt', 'Apagar meus dados'],
  ['en', 'Delete my data'],
] as [Lingua, string][])('the conversation drawn again in place, in %s', (lingua, apagar) => {
  const textos = TEXTOS_DA_CONVERSA[lingua];
  /** The page for whoever is signed in, inside the layout, which stays. */
  const desenharPara = async ({ acesso }: { acesso: string }) => {
    navegador.set(COOKIE_CONTA, acesso);
    const pagina = (await paraONavegador(await PaginaDaConversa())) as ReactNode;
    await aba.desenhar(createElement(LayoutDaCasa, null as never, pagina));
  };

  beforeEach(() => {
    responder = (init) => POST(new Request('http://localhost/casa/chat', init));
    if (lingua === 'en') vi.stubEnv('INGLES', 'ligado');
    navegador.set(COOKIE_LINGUA, lingua);
  });

  it('for another session starts over, and what was not saved comes back only for its own', async () => {
    const a = await pessoa('A pergunta da primeira?');
    const b = await pessoa('A pergunta da segunda?');
    const antes = [await mensagensDaSessao(a.id), await mensagensDaSessao(b.id)];
    await desenharPara(a);
    expect(aba.texto()).toContain('A pergunta da primeira?');

    // The page is the first one's, and the second one is signed in.
    navegador.set(COOKIE_CONTA, b.acesso);
    await aba.digitar('a resposta da primeira');
    await aba.enviar();
    await chegar();
    expect(aba.texto()).toContain(textos.erro);
    await aba.digitar('o rascunho da primeira');
    await aba.tocar(apagar);
    expect(aba.tem('alertdialog')).toBe(true);
    expect(pedidos.map((p) => p.corpo)).toEqual([{ tipo: 'resposta', texto: 'a resposta da primeira', daPagina: a.id }]);
    expect(refresh).not.toHaveBeenCalled();

    await desenharPara(b);
    expect(aba.texto()).toContain('A pergunta da segunda?');
    expect(aba.tudo()).not.toContain('da primeira');
    expect([aba.campo(), aba.guardados(), aba.tem('alertdialog')]).toEqual(['', [], false]);
    expect(aba.texto()).not.toContain(textos.erro);
    await aba.tocar(textos.pular);
    await chegar();
    expect(pedidos.slice(1).map((p) => p.corpo)).toEqual([{ tipo: 'pular', daPagina: b.id }]);
    await aba.digitar('o rascunho da segunda');

    await desenharPara(a);
    expect(aba.tudo()).not.toContain('da segunda');
    expect(aba.guardados()).toEqual(['a resposta da primeira', 'o rascunho da primeira']);
    expect([aba.campo(), aba.tem('alertdialog')]).toEqual(['', false]);
    // Shown, never sent by itself; and only the second one's own turn ran.
    expect(pedidos).toHaveLength(2);
    expect(turno.mock.calls).toEqual([[b.id, { tipo: 'pular' }, expect.anything()]]);
    expect([await mensagensDaSessao(a.id), await mensagensDaSessao(b.id)]).toEqual(antes);
  });

  it('for the same session goes on: what was typed and what was open stay', async () => {
    const a = await pessoa('A pergunta da primeira?');
    await desenharPara(a);
    await aba.digitar('o rascunho da primeira');
    await aba.tocar(apagar);
    await desenharPara(a);
    expect([aba.campo(), aba.guardados(), aba.tem('alertdialog')]).toEqual(['o rascunho da primeira', [], true]);
  });
});
