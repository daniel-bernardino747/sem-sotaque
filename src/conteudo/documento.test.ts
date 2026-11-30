// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { createElement, type FunctionComponent } from 'react';
import { prerender } from 'react-dom/static';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** The browser's cookies, as `next/headers` reads them in a request. */
const navegador = new Map<string, string>();
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (nome: string) => (navegador.has(nome) ? { name: nome, value: navegador.get(nome) } : undefined),
  }),
}));

const { COOKIE_LINGUA } = await import('@/lingua/servidor');
const { blocos, documento, documentoNaLingua } = await import('./documento');

/** A page as the server sends it. */
async function paginaComo(Pagina: FunctionComponent): Promise<string> {
  const { prelude } = await prerender(createElement(Pagina));
  return new Response(prelude).text();
}

beforeEach(() => navegador.clear());
afterEach(() => vi.unstubAllEnvs());

describe('blocos', () => {
  it('reads the title, the headings, the lists and the paragraphs, with the bold runs', () => {
    expect(blocos('# Termos\n\nUm **dois**.\ncontinua\n\n## Conta\n\n- primeiro\n- **segundo**\n')).toEqual([
      { tipo: 'titulo', texto: 'Termos' },
      {
        tipo: 'paragrafo',
        trechos: [
          { texto: 'Um ', negrito: false },
          { texto: 'dois', negrito: true },
          { texto: '.\ncontinua', negrito: false },
        ],
      },
      { tipo: 'secao', texto: 'Conta' },
      {
        tipo: 'lista',
        itens: [[{ texto: 'primeiro', negrito: false }], [{ texto: 'segundo', negrito: true }]],
      },
    ]);
  });
});

const texto = (nome: 'termos' | 'privacidade') =>
  documento(nome)
    .flatMap((b) => (b.tipo === 'paragrafo' ? b.trechos : b.tipo === 'lista' ? b.itens.flat() : [{ texto: b.texto }]))
    .map((t) => t.texto)
    .join(' ');

describe('os termos e a política (step 22, Q25)', () => {
  it('both say who is responsible, how to reach them, and that no lawyer has read them yet', () => {
    for (const nome of ['termos', 'privacidade'] as const) {
      for (const trecho of ['CNPJ', 'hello@teamdbsolutions.com', 'advogado']) expect(texto(nome)).toContain(trecho);
    }
  });

  it('the policy names where the data goes, what is kept, the reading opt-in and how to erase', () => {
    for (const trecho of [
      'Anthropic',
      'TypeSafe',
      'Stripe',
      'GitHub',
      'Google',
      'Pode ler',
      'só números',
      'Apagar meus dados',
      'cookie',
      'LGPD',
      'ANPD',
    ]) {
      expect(texto('privacidade')).toContain(trecho);
    }
  });

  it('the terms say the price, the quota, how to cancel, the 7 days and that erasing cancels', () => {
    for (const trecho of ['R$ 99', '15 vagas', '3 versões', 'Gerenciar assinatura', '7 dias', 'art. 49', 'Apagar meus dados', 'cancela a assinatura na hora']) {
      expect(texto('termos')).toContain(trecho);
    }
  });
});

/** A folder with invented texts, read in place of the app's: no English one goes into the app (V24). */
let pasta: string;
const escrever = (arquivo: string, texto: string) => writeFileSync(path.join(pasta, 'src', 'conteudo', arquivo), texto);
function textosInventados() {
  pasta = mkdtempSync(path.join(tmpdir(), 'documento-'));
  mkdirSync(path.join(pasta, 'src', 'conteudo'), { recursive: true });
  escrever('termos.md', '# Termos inventados');
  vi.spyOn(process, 'cwd').mockReturnValue(pasta);
}
afterEach(() => {
  vi.restoreAllMocks();
  if (pasta) rmSync(pasta, { recursive: true, force: true });
});

describe('the language of the terms and the policy (V24)', () => {
  it('is English only with a text in English', () => {
    textosInventados();
    expect(documentoNaLingua('termos', 'en')).toEqual({ lingua: 'pt', blocos: [{ tipo: 'titulo', texto: 'Termos inventados' }] });

    escrever('termos-en.md', '# Invented terms');
    expect(documentoNaLingua('termos', 'en')).toEqual({ lingua: 'en', blocos: [{ tipo: 'titulo', texto: 'Invented terms' }] });
    expect(documentoNaLingua('termos', 'pt').lingua).toBe('pt');
  });

  it('is English on the page only with the lock on too', async () => {
    const { default: Termos } = await import('@/app/termos/page');
    textosInventados();
    escrever('termos-en.md', '# Invented terms');
    navegador.set(COOKIE_LINGUA, 'en');

    vi.stubEnv('INGLES', '');
    expect(await paginaComo(Termos)).toContain('<h1>Termos inventados</h1>');
    vi.stubEnv('INGLES', 'ligado');
    const ingles = await paginaComo(Termos);
    expect(ingles).toContain('<h1>Invented terms</h1>');
    expect(ingles).toMatch(/<article[^>]*lang="en"/);
  });

  it('is Portuguese today in both languages: no text in English was approved', () => {
    for (const nome of ['termos', 'privacidade'] as const) {
      for (const lingua of ['pt', 'en'] as const) expect(documentoNaLingua(nome, lingua)).toEqual({ lingua: 'pt', blocos: documento(nome) });
    }
  });
});

const PAGINAS = [
  ['termos', () => import('@/app/termos/page')],
  ['privacidade', () => import('@/app/privacidade/page')],
] as const;

/** A document's words as its Markdown file has them, marks and line breaks aside. */
const doArquivo = (nome: string) =>
  readFileSync(path.join(process.cwd(), 'src', 'conteudo', `${nome}.md`), 'utf8')
    .replace(/^(#{1,2}|-) /gm, '')
    .replaceAll('**', '')
    .replace(/\s+/g, ' ')
    .trim();

/** The words of some markup. */
const palavras = (html: string) =>
  html
    .replace(/<\/(h1|h2|p|li)>/g, ' ')
    .replace(/<[^>]+>/g, '')
    .replaceAll('&quot;', '"')
    .replaceAll('&#x27;', "'")
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&amp;', '&')
    .replace(/\s+/g, ' ')
    .trim();

describe.each(PAGINAS)('/%s', (nome, abrir) => {
  const html = async () => {
    const { default: Pagina } = await abrir();
    return paginaComo(Pagina);
  };

  it.each([
    ['in Portuguese', 'ligado', undefined],
    ['in English, with no approved text', 'ligado', 'en'],
    ['with the cookie in English and the lock off', '', 'en'],
  ])('%s, is the whole Portuguese text, marked as Portuguese', async (_quando, trava, cookie) => {
    vi.stubEnv('INGLES', trava);
    if (cookie) navegador.set(COOKIE_LINGUA, cookie);
    const artigo = /<article[^>]*lang="pt-BR"[^>]*>([\s\S]*)<\/article>/.exec(await html());
    expect(palavras(artigo![1])).toBe(doArquivo(nome));
  });

  it('is in the look of the app, without Clio’s face', async () => {
    const pagina = await html();
    expect(pagina).toContain('clio-base clio-app');
    expect(pagina).not.toMatch(/faixa|<img/);
  });

  it('has the links of every footer in the language of the app', async () => {
    const rodape = async () => palavras(/<footer[\s\S]*<\/footer>/.exec(await html())![0]);
    vi.stubEnv('INGLES', 'ligado');
    expect(await rodape()).toContain('Código-fonte');
    navegador.set(COOKIE_LINGUA, 'en');
    expect(await rodape()).toContain('Source code');
    vi.stubEnv('INGLES', '');
    expect(await rodape()).toContain('Código-fonte');
  });
});
