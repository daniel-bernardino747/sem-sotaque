// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { createElement, type ComponentProps } from 'react';
import { prerender } from 'react-dom/static';
import { afterAll, afterEach, beforeEach, describe, expect, inject, it, vi } from 'vitest';

import { assinarConta } from '@/assinatura/falso';
import { entrar, registrarConsentimento, sessaoDaConta } from '@/db';
import { fecharDb } from '@/db/client';

/** The browser's cookies, as `next/headers` would read them in a request. */
const navegador = new Map<string, string>();
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (nome: string) => (navegador.has(nome) ? { name: nome, value: navegador.get(nome) } : undefined),
  }),
}));
// `connection()` marks a page as per request; outside a request it throws.
vi.mock('next/server', async (original) => ({ ...(await original<object>()), connection: async () => {} }));

const { COOKIE_CONTA } = await import('@/conta/acesso');
const { ProvedorDaLingua } = await import('@/lingua/cliente');
const { COOKIE_LINGUA } = await import('@/lingua/servidor');
const { Moldura } = await import('./moldura');
const { MolduraNova } = await import('./moldura-nova');
const { Abertura } = await import('./abertura');

const semBanco = !inject('bancoDisponivel');
afterAll(fecharDb);
beforeEach(() => navegador.clear());
afterEach(() => vi.unstubAllEnvs());

/** An invented person, signed in. */
async function pessoa({ assina = true, consentiu = true } = {}) {
  const r = await entrar({ provedor: 'github', idNoProvedor: `moldura-${randomUUID()}`, email: null, nome: 'Inventada' });
  if (r.tipo !== 'entrou') throw new Error(r.tipo);
  if (assina) await assinarConta(r.conta.id);
  const sessao = (await sessaoDaConta(r.conta.id))!;
  if (consentiu) await registrarConsentimento(sessao.id, 'v4');
  navegador.set(COOKIE_CONTA, r.acesso);
}

type Props = Omit<ComponentProps<typeof MolduraNova>, 'children'>;

/** The frame as the server sends it. */
async function abrir(props: Props): Promise<string> {
  const { prelude } = await prerender(createElement(MolduraNova, props as ComponentProps<typeof MolduraNova>, 'a tela'));
  return new Response(prelude).text();
}

const menu = (html: string) => /<nav[\s\S]*?<\/nav>/.exec(html)?.[0] ?? null;
const links = (html: string) => [...html.matchAll(/<a [^>]*?href="([^"]+)"/g)].map((m) => m[1]);
const rodape = (html: string) => /<footer[\s\S]*?<\/footer>/.exec(html)?.[0] ?? '';
const TODAS = ['inicio', 'conversa', 'vagas', 'curriculo', 'conta'] as const;
/** The links marked as where the person is. */
const atuais = (html: string) => [...html.matchAll(/<a [^>]*?aria-current="page"[^>]*>/g)].map((m) => /href="([^"]+)"/.exec(m[0])![1]);

describe.skipIf(semBanco)('the new frame', () => {
  it.each([
    ['inicio', '/casa'],
    ['conversa', '/casa/conversa'],
    ['vagas', '/casa/vagas'],
    ['curriculo', '/casa/curriculo'],
    ['conta', '/casa/conta'],
  ] as const)('marks only %s as where the person is', async (area, caminho) => {
    await pessoa();
    expect(atuais(await abrir({ area }))).toEqual([caminho]);
  });

  it('the menu is plain links, with the Conta at the top, out of it', async () => {
    await pessoa();
    const html = await abrir({ area: 'inicio' });
    expect(menu(html)).toContain('aria-label="Menu principal"');
    expect(menu(html)!.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean)).toEqual(['Início', 'Conversa', 'Vagas', 'Currículo']);
    // Nothing to submit: opening an area calls no action (V6).
    expect(menu(html)).not.toMatch(/<form|<button/);
    expect(menu(html)).not.toContain('/casa/conta');
    expect(links(html.slice(0, html.indexOf('<nav')))).toEqual(['/casa/conta']);
  });

  it.each([
    ['at the consent', { consentiu: false }],
    ['without a subscription', { assina: false }],
  ])('%s there is no menu, and the foot has "Sair" and "Apagar meus dados"', async (_quando, quem) => {
    await pessoa(quem);
    const html = await abrir({ area: 'inicio' });
    expect(menu(html)).toBeNull();
    expect(rodape(html)).toContain('Sair');
    expect(rodape(html)).toContain('Apagar meus dados');
  });

  it.each([
    ['with the menu', {}],
    ['at the consent', { consentiu: false }],
    ['without a subscription', { assina: false }],
  ])('%s, every area has one "Apagar meus dados", in the foot, after the screen', async (_quando, quem) => {
    await pessoa(quem);
    const areas: Props[] = [...TODAS.map((area) => ({ area })), { area: 'conversa', voltar: '/casa' }];
    for (const props of areas) {
      const html = await abrir(props);
      expect(html.split('Apagar meus dados'), props.area).toHaveLength(2);
      expect(rodape(html), props.area).toContain('Apagar meus dados');
      expect(html.indexOf('<footer'), props.area).toBeGreaterThan(html.indexOf('</main>'));
    }
  });

  it('"Sair" is in the foot only without the menu, and never in the area of the Conta', async () => {
    await pessoa();
    for (const area of TODAS) expect(rodape(await abrir({ area })), area).not.toContain('Sair');
    await pessoa({ assina: false });
    for (const area of TODAS) expect(rodape(await abrir({ area })).includes('Sair'), area).toBe(area !== 'conta');
  });

  it('signed out, there is no foot', async () => {
    expect(await abrir({ area: 'inicio' })).not.toMatch(/<footer|Apagar meus dados/);
  });

  it('without the menu, the Conta has the way back', async () => {
    await pessoa({ assina: false });
    expect(await abrir({ area: 'conta' })).toMatch(/<a [^>]*href="\/casa"[^>]*>Voltar<\/a>/);
  });

  it('with a question open, there is a "Voltar" at the top for when the phone hides the menu (V8)', async () => {
    await pessoa();
    const conversando = await abrir({ area: 'conversa', voltar: '/casa/vagas/uma' });
    expect(conversando).toMatch(/<a class="[^"]*clio-voltar[^"]*" href="\/casa\/vagas\/uma">/);
    expect(conversando).toContain('clio-conversando');
    // The computer keeps the menu, so it is still there.
    expect(menu(conversando)).not.toBeNull();

    const parada = await abrir({ area: 'conversa' });
    expect(parada).not.toContain('Voltar');
    expect(parada).not.toContain('clio-conversando');
  });

  it('on a phone, and only there, the open question hides the menu and shows the "Voltar"', () => {
    const css = readFileSync(path.join(__dirname, '../../_visual/moldura.css'), 'utf8').replace(/\s+/g, ' ');
    const celular = /@media \(max-width: 899px\) \{ (\.clio-conversando[\s\S]*?\}) \}/.exec(css)?.[1];
    expect(celular).toMatch(/\.clio-conversando \.clio-menu, \.clio-conversando \.clio-marca \{ display: none; \}/);
    expect(celular).toMatch(/\.clio-conversando \.clio-voltar \{ display: inline-flex; \}/);
    expect(css.match(/\.clio-conversando/g)).toHaveLength(3);
  });

  /** The frame's CSS, in one line: before and from the rules of a computer. */
  const [todas, computador] = readFileSync(path.join(__dirname, '../../_visual/moldura.css'), 'utf8')
    .replace(/\s+/g, ' ')
    .split('@media (min-width: 900px)');

  it('the foot comes after the screen: on a phone before the menu, on a computer under the screen', () => {
    const ordem = (classe: string) => Number(new RegExp(String.raw`\.clio-app \.${classe} \{[^}]*? order: (\d)`).exec(todas)?.[1]);
    expect(ordem('clio-tela')).toBeLessThan(ordem('clio-pe'));
    // The menu sticks to the foot of the phone; last, it rests below the foot and covers none of it.
    expect(ordem('clio-pe')).toBeLessThan(ordem('clio-menu'));

    expect(computador).toMatch(/\.clio-app \.clio-com-menu \{[^}]*grid-template-rows: 1fr auto;/);
    expect(computador).toMatch(/\.clio-app \.clio-menu \{[^}]*grid-row: 1 \/ span 2;/);
    expect(computador).toMatch(/\.clio-app \.clio-com-menu \.clio-pe \{[^}]*grid-column: 2;/);
  });

  it("while the foot's confirmation is open, Clio's face is hidden (V14), and the page holds on to the foot", () => {
    expect(todas).toMatch(/\.clio-app:has\(\.clio-pe \[role='alertdialog'\]\) img\[src\^='\/clio\/'\] \{ visibility: hidden; \}/);
    expect(todas).toMatch(/\.clio-app:has\(\.clio-pe \[role='alertdialog'\]\) \.clio-tela \{ overflow-anchor: none; \}/);
  });

  it('records the link as opened only before the menu: opening an area writes nothing', async () => {
    const temAbertura = (no: unknown): boolean => {
      if (Array.isArray(no)) return no.some(temAbertura);
      if (!no || typeof no !== 'object') return false;
      const { type, props } = no as { type?: unknown; props?: { children?: unknown } };
      return type === Abertura || temAbertura(props?.children);
    };
    await pessoa();
    expect(temAbertura(await MolduraNova({ area: 'inicio', children: null }))).toBe(false);
    await pessoa({ consentiu: false });
    expect(temAbertura(await MolduraNova({ area: 'inicio', children: null }))).toBe(true);
  });

  it("the top says only the word Clio, without Clio's face", async () => {
    await pessoa();
    const topo = /<header[\s\S]*?<\/header>/.exec(await abrir({ area: 'conta' }))![0];
    expect(topo.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean)).toEqual(['Clio', 'Conta']);
    expect(topo).not.toMatch(/<img|clio-rosto/);
  });

  it('in English, says everything in English, with its own `lang`', async () => {
    vi.stubEnv('INGLES', 'ligado');
    navegador.set(COOKIE_LINGUA, 'en');
    await pessoa();
    const html = await abrir({ area: 'conversa', voltar: '/casa' });
    expect(html).toMatch(/^<div class="clio-base [^"]*" lang="en">/);
    expect(menu(html)).toContain('aria-label="Main menu"');
    expect(menu(html)!.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean)).toEqual(['Home', 'Interview', 'Jobs', 'Résumé']);
    for (const texto of ['Back', 'Account']) expect(html).toContain(texto);

    // The foot too: "Delete my data" is a client component.
    await pessoa({ assina: false });
    const semMenu = await abrir({ area: 'inicio' });
    expect(semMenu).toContain('Sign out');
    expect(semMenu).toContain('Delete my data');
    expect(semMenu).not.toMatch(/Sair|Apagar/);
  });

  it('in English, the old frame stays in Portuguese, "Apagar meus dados" too', async () => {
    vi.stubEnv('INGLES', 'ligado');
    navegador.set(COOKIE_LINGUA, 'en');
    await pessoa();
    // Inside the root layout's provider, as every page is.
    const props = { lingua: 'en' } as ComponentProps<typeof ProvedorDaLingua>;
    const { prelude } = await prerender(createElement(ProvedorDaLingua, props, createElement(Moldura, null, 'a tela')));
    const html = await new Response(prelude).text();
    expect(html).toContain('Apagar meus dados');
    expect(html).not.toContain('Delete my data');
  });

  it('with the lock off, is in Portuguese even with the cookie in English', async () => {
    vi.stubEnv('INGLES', '');
    navegador.set(COOKIE_LINGUA, 'en');
    await pessoa({ assina: false });
    const html = await abrir({ area: 'inicio' });
    expect(html).toMatch(/^<div class="clio-base [^"]*" lang="pt-BR">/);
    expect(html).toContain('Apagar meus dados');
    expect(html).not.toContain('Delete my data');
  });

  it('MODO=local has no "Sair", and every area has "Apagar meus dados" in the foot', async () => {
    vi.stubEnv('MODO', 'local');
    for (const area of TODAS) {
      const html = await abrir({ area });
      expect(html, area).not.toContain('Sair');
      expect(rodape(html), area).toContain('Apagar meus dados');
    }
  });
});
