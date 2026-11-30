// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { randomUUID } from 'node:crypto';

import { prerender } from 'react-dom/static';
import { afterAll, afterEach, beforeEach, describe, expect, inject, it, vi } from 'vitest';

import { arquivoInventado } from '@/arquivo-do-corpus/inventado';
import { assinarConta } from '@/assinatura/falso';
import { entrar, importarCorpusDeArquivo, registrarConsentimento, sessaoDaConta } from '@/db';
import { fecharDb } from '@/db/client';
import { LINGUAS } from '@/lingua';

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
const { COOKIE_LINGUA } = await import('@/lingua/servidor');
const { TEXTOS_DE_EXPORTAR } = await import('../_textos/exportar');
const { default: PaginaDeExportar } = await import('./page');

const semBanco = !inject('bancoDisponivel');
afterAll(fecharDb);
beforeEach(() => {
  navegador.clear();
  vi.stubEnv('INGLES', 'ligado');
});
afterEach(() => vi.unstubAllEnvs());

/** An invented person, signed in. */
async function pessoa({ assina = false, consentiu = true, corpus = true, confidencial = false } = {}) {
  const r = await entrar({ provedor: 'google', idNoProvedor: `tela-exportar-${randomUUID()}`, email: null, nome: 'Inventada' });
  if (r.tipo !== 'entrou') throw new Error(r.tipo);
  if (assina) await assinarConta(r.conta.id);
  const sessao = (await sessaoDaConta(r.conta.id))!;
  if (consentiu) await registrarConsentimento(sessao.id, 'v4');
  if (corpus) {
    const arquivo = arquivoInventado();
    arquivo.affiliations.forEach((a, i) => (a.confidencial = confidencial && i === 0));
    await importarCorpusDeArquivo(sessao.id, JSON.stringify(arquivo));
  }
  navegador.set(COOKIE_CONTA, r.acesso);
}

async function abrir(): Promise<string> {
  const { prelude } = await prerender(await PaginaDeExportar());
  return new Response(prelude).text();
}

describe.skipIf(semBanco)('the page that downloads the Corpus', () => {
  it.each([
    ['without a subscription', false],
    ['with one', true],
  ])('opens %s, in the look of the app, and leads to the file', async (_quando, assina) => {
    await pessoa({ assina });
    const html = await abrir();
    expect(html).toContain('clio-base clio-app');
    expect(html.includes('<nav')).toBe(assina);
    expect(html).toMatch(/<a [^>]*href="\/casa\/exportar\/arquivo"[^>]*>Baixar meu Corpus<\/a>/);
    expect(html).not.toMatch(/faixa|clio-rosto/);
  });

  it.each(LINGUAS)('warns of the confidential companies (%s), and only when there is one', async (lingua) => {
    navegador.set(COOKIE_LINGUA, lingua);
    const aviso = TEXTOS_DE_EXPORTAR[lingua].confidenciais;
    await pessoa({ confidencial: true });
    expect(await abrir()).toContain(aviso);
    await pessoa();
    expect(await abrir()).not.toContain(aviso);
  });

  it('with the lock off, is in Portuguese even with the cookie in English', async () => {
    vi.stubEnv('INGLES', '');
    navegador.set(COOKIE_LINGUA, 'en');
    await pessoa({ confidencial: true });
    expect(await abrir()).toContain(TEXTOS_DE_EXPORTAR.pt.confidenciais);
  });

  it('has the warning in the words it always had', () => {
    expect(TEXTOS_DE_EXPORTAR.pt.confidenciais).toBe(
      'O arquivo traz o nome das empresas marcadas como confidenciais. Só mande para quem pode saber.',
    );
  });

  it.each([
    ['before the consent', false],
    ['after it', true],
  ])('with nothing told yet, %s, opens with nothing to download', async (_quando, consentiu) => {
    await pessoa({ consentiu, corpus: false });
    const html = await abrir();
    expect(html).toContain(TEXTOS_DE_EXPORTAR.pt.vazio);
    expect(html).not.toContain('/casa/exportar/arquivo');
  });

  it('signed out, sends to the sign-in', async () => {
    await expect(PaginaDeExportar()).rejects.toMatchObject({ digest: expect.stringMatching(/^NEXT_REDIRECT;.*;\/entrar;/) });
  });
});
