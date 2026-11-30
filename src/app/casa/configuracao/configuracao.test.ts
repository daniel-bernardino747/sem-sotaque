// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { prerender } from 'react-dom/static';
import { afterAll, afterEach, beforeEach, describe, expect, inject, it, vi } from 'vitest';

import { fecharDb } from '@/db/client';
import type { StatusDosCaminhos } from '@/llm/disponibilidade';

// Outside a request, `connection()` throws; the page calls it first so a build never makes it a static 404.
vi.mock('next/server', async (original) => ({ ...(await original<typeof import('next/server')>()), connection: async () => {} }));

/** The browser's cookies, as `next/headers` would read them in a request. */
const navegador = new Map<string, string>();
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (nome: string) => (navegador.has(nome) ? { name: nome, value: navegador.get(nome) } : undefined),
  }),
}));

/** An invented machine: no test runs a CLI. */
const MAQUINA: StatusDosCaminhos = {
  api: { disponivel: false, motivo: { codigo: 'sem_chave' } },
  assinatura_claude: { disponivel: true, detalhe: { codigo: 'claude', extra: 'max' } },
  assinatura_chatgpt: { disponivel: false, motivo: { codigo: 'codex_antigo', extra: '9.8.7' } },
};
vi.mock('@/llm/disponibilidade', async (original) => ({
  ...(await original<typeof import('@/llm/disponibilidade')>()),
  statusDosCaminhos: async () => MAQUINA,
}));

// Only `src/db/configuracao.test.ts` writes the instance's one row, which every test file shares.
const gravar = vi.hoisted(() => vi.fn(async () => {}));
vi.mock('@/db', async (original) => ({ ...(await original<typeof import('@/db')>()), gravarConfiguracao: gravar }));

const { COOKIE_LINGUA } = await import('@/lingua/servidor');
const { default: pagina } = await import('./page');
const { salvarConfiguracao } = await import('../acoes');

const semBanco = !inject('bancoDisponivel');
afterAll(fecharDb);

/** What `notFound()` throws: Next reads the digest. */
async function digest(promessa: Promise<unknown>): Promise<string | undefined> {
  const erro = await promessa.then(
    () => null,
    (e: unknown) => e,
  );
  return (erro as { digest?: string } | null)?.digest;
}

const VAZIO = { erro: null, salvo: false, valores: null };
const escolha = (caminho: string, modeloCodex = '') => {
  const form = new FormData();
  form.set('caminho', caminho);
  form.set('modeloCodex', modeloCodex);
  return form;
};

beforeEach(() => {
  navegador.clear();
  gravar.mockClear();
});
afterEach(() => vi.unstubAllEnvs());

describe('a configuração, no hospedado', () => {
  it.each([
    ['unset MODO', ''],
    ['MODO=hospedado', 'hospedado'],
  ])('does not exist (%s): the page and its action are a 404', async (_, valor) => {
    vi.stubEnv('MODO', valor);
    expect(await digest(pagina())).toBe('NEXT_HTTP_ERROR_FALLBACK;404');
    expect(await digest(salvarConfiguracao(VAZIO, escolha('assinatura_claude')))).toBe('NEXT_HTTP_ERROR_FALLBACK;404');
    expect(gravar).not.toHaveBeenCalled();
  });
});

describe.skipIf(semBanco)('a configuração, no MODO=local', () => {
  beforeEach(() => {
    vi.stubEnv('MODO', 'local');
    vi.stubEnv('INGLES', 'ligado');
  });

  const abrir = async () => {
    const { prelude } = await prerender(await pagina());
    return new Response(prelude).text();
  };
  /** The input of a way, as the page has it. */
  const opcao = (html: string, caminho: string) => new RegExp(`<input [^>]*value="${caminho}"[^>]*>`).exec(html)![0];

  it('is in the look of the app, with only the ways available now to choose', async () => {
    const html = await abrir();
    expect(html).toContain('clio-base clio-app');
    expect(html).toContain('<h1>Configuração</h1>');
    expect(html).not.toMatch(/faixa|clio-rosto/);
    expect(opcao(html, 'assinatura_claude')).not.toContain('disabled');
    for (const caminho of ['api', 'assinatura_chatgpt']) expect(opcao(html, caminho)).toContain('disabled');
  });

  it.each([
    ['pt', 'Não há ANTHROPIC_API_KEY no .env.', 'Logado no Claude.ai (plano max).', 'Esta versão do codex é anterior à 9.8.7, a conferida: atualize o codex.'],
    ['en', 'There is no ANTHROPIC_API_KEY in .env.', 'Signed in to Claude.ai (max plan).', 'This codex version is older than 9.8.7, the one that was checked: update codex.'],
  ])('says in the language chosen (%s) how each way is', async (lingua, ...textos) => {
    navegador.set(COOKIE_LINGUA, lingua);
    const html = await abrir();
    for (const texto of textos) expect(html).toContain(texto);
  });

  it('with the lock off, is in Portuguese even with the cookie in English', async () => {
    vi.stubEnv('INGLES', '');
    navegador.set(COOKIE_LINGUA, 'en');
    expect(await abrir()).toContain('<h1>Configuração</h1>');
  });

  it('saves an available way, and hands back what was chosen', async () => {
    expect(await salvarConfiguracao(VAZIO, escolha('assinatura_claude', 'modelo-x'))).toEqual({
      erro: null,
      salvo: true,
      valores: { caminho: 'assinatura_claude', modeloCodex: 'modelo-x' },
    });
    expect(gravar.mock.calls).toEqual([[{ caminho: 'assinatura_claude', modeloCodex: 'modelo-x' }]]);
  });

  it('refuses a way that does not exist or is not available now, and hands back what was chosen', async () => {
    expect(await salvarConfiguracao(VAZIO, escolha('outro', 'modelo-x'))).toEqual({
      erro: { codigo: 'escolha' },
      salvo: false,
      valores: { caminho: null, modeloCodex: 'modelo-x' },
    });
    expect(await salvarConfiguracao(VAZIO, escolha('api', 'modelo-x'))).toEqual({
      erro: { codigo: 'sem_chave' },
      salvo: false,
      valores: { caminho: 'api', modeloCodex: 'modelo-x' },
    });
    expect(gravar).not.toHaveBeenCalled();
  });
});
