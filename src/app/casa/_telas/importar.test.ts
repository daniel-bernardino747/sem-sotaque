// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { randomUUID } from 'node:crypto';

import { eq } from 'drizzle-orm';
import { prerender } from 'react-dom/static';
import { afterAll, afterEach, beforeEach, describe, expect, inject, it, vi } from 'vitest';

import { LIMITE_ARQUIVO } from '@/arquivo-do-corpus/limites';
import { assinarConta } from '@/assinatura/falso';
import { entrar, gravarImportacao, registrarConsentimento, sessaoDaConta } from '@/db';
import { db, fecharDb } from '@/db/client';
import * as t from '@/db/schema';

import { TEXTOS_DE_EXPORTAR } from '../_textos/exportar';
import { TEXTOS_DE_IMPORTAR } from '../_textos/importar';

/** The browser's cookies, as `next/headers` would read them in a request. */
const navegador = new Map<string, string>();
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (nome: string) => (navegador.has(nome) ? { name: nome, value: navegador.get(nome) } : undefined),
  }),
}));
// The model, fake: every call fails, and none leaves this process.
vi.mock('@/llm/cliente', async (original) => ({
  ...(await original<object>()),
  llm: () => ({
    chamar: async () => {
      throw new Error('the fake model failed');
    },
  }),
}));

// The real import, unless a test says how it fails.
vi.mock('@/import', async (original) => {
  const real = await original<typeof import('@/import')>();
  return { ...real, importarCurriculo: vi.fn(real.importarCurriculo) };
});

const { ErroImport, importarCurriculo } = await import('@/import');
const { COOKIE_CONTA } = await import('@/conta/acesso');
const { COOKIE_LINGUA } = await import('@/lingua/servidor');
const { enviarArquivoDoCorpus, enviarCurriculo } = await import('../acoes');
const pagina = await import('../conversa/page');

const semBanco = !inject('bancoDisponivel');
afterAll(fecharDb);
beforeEach(() => {
  navegador.clear();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

function emIngles() {
  vi.stubEnv('INGLES', 'ligado');
  navegador.set(COOKIE_LINGUA, 'en');
}

/** The session the page was made for: the person who signed in last. */
let daPagina = '';

/** An invented person, signed in, subscribed and at the import; `formato` is how the Corpus came in, if it did. */
async function pessoa(formato?: 'texto' | 'corpus') {
  const r = await entrar({ provedor: 'github', idNoProvedor: `importar-${randomUUID()}`, email: null, nome: 'Inventada' });
  if (r.tipo !== 'entrou') throw new Error(r.tipo);
  await assinarConta(r.conta.id);
  const { id } = (await sessaoDaConta(r.conta.id))!;
  await registrarConsentimento(id, 'v4');
  daPagina = id;
  if (formato) {
    await gravarImportacao(id, {
      formato: 'texto',
      textoExtraido: 'Um currículo inventado.',
      corpus: {
        affiliations: [
          {
            ref: 'a1',
            organizacao: 'Lumen Inventada',
            cargo: 'Dev',
            tipo: 'emprego',
            periodoOriginal: '2020 a 2022',
            periodoInicio: null,
            periodoFim: null,
            stack: [],
          },
        ],
        accomplishments: [
          { ref: 'c1', affiliationRef: 'a1', tipo: 'engineering', enunciado: 'Reduzi o tempo do fechamento.' },
          { ref: 'c2', affiliationRef: null, tipo: 'engineering', enunciado: 'Publiquei uma biblioteca.' },
        ],
        linhas: [],
      },
    });
    await db().update(t.importacoes).set({ formato }).where(eq(t.importacoes.sessaoId, id));
  }
  navegador.set(COOKIE_CONTA, r.acesso);
}

async function abrir(): Promise<string> {
  const { prelude } = await prerender(await pagina.default());
  return new Response(prelude).text();
}
/** Only the screen, without the frame around it. */
const tela = (html: string) => /<main[\s\S]*<\/main>/.exec(html)![0];
const palavras = (html: string) =>
  tela(html)
    .replace(/<!-- -->/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ');

describe.skipIf(semBanco)('the import', () => {
  it('is in the frame, with the menu, and has the three ways in', async () => {
    await pessoa();
    const html = await abrir();
    expect(html).toMatch(/<a (?=[^>]*href="\/casa\/conversa")(?=[^>]*aria-current="page")/);
    expect(html).not.toContain('clio-conversando');
    for (const campo of ['name="pdf"', 'name="texto"', 'name="corpus"']) expect(tela(html)).toContain(campo);
    expect(html.match(/<button[^>]*>Apagar meus dados</g)).toHaveLength(1);
  });

  it('in English, says it all in English; with the lock closed, in Portuguese', async () => {
    await pessoa();
    emIngles();
    const ingles = palavras(await abrir());
    for (const trecho of ['Your résumé', 'Read my résumé', 'I have a Clio file']) expect(ingles).toContain(trecho);
    expect(ingles).not.toMatch(/currículo|arquivo|Cole/);
    vi.stubEnv('INGLES', '');
    expect(palavras(await abrir())).toContain('Ler meu currículo');
  });

  it('and “Baixar meu Corpus” call each other by the same name, in each language', () => {
    for (const lingua of ['pt', 'en'] as const) {
      expect(TEXTOS_DE_EXPORTAR[lingua].levar).toContain(`“${TEXTOS_DE_IMPORTAR[lingua].arquivo.titulo}”`);
      expect(TEXTOS_DE_IMPORTAR[lingua].arquivo.texto).toContain(`“${TEXTOS_DE_EXPORTAR[lingua].baixar}”`);
    }
  });

  it('shows the draft of what it read', async () => {
    await pessoa('texto');
    const rascunho = palavras(await abrir());
    for (const trecho of [
      'Encontrei 1 experiência e 2 coisas que você fez.',
      'Lumen Inventada',
      'Dev · 2020 a 2022',
      'Reduzi o tempo do fechamento.',
      'Publiquei uma biblioteca.',
      'Começar as perguntas',
    ]) {
      expect(rascunho).toContain(trecho);
    }
    await pessoa('corpus');
    const doArquivo = palavras(await abrir());
    expect(doArquivo).toContain('Seu Corpus chegou');
    expect(doArquivo).toContain('Continuar a conversa');
  });

  it('counts what it found, in each language', () => {
    const { pt, en } = TEXTOS_DE_IMPORTAR;
    expect(pt.rascunho.encontrei(3, 14)).toBe('Encontrei 3 experiências e 14 coisas que você fez.');
    expect(pt.rascunho.encontrei(1, 1)).toBe('Encontrei 1 experiência e 1 coisa que você fez.');
    expect(pt.rascunho.encontrei(0, 0)).toMatch(/^Não encontrei/);
    expect(en.rascunho.encontrei(3, 14)).toBe('I found 3 experiences and 14 things you did.');
    expect(en.rascunho.encontrei(1, 1)).toBe('I found 1 experience and 1 thing you did.');
    expect(en.rascunho.encontrei(0, 0)).toMatch(/^I didn’t find/);
  });

  it.each([
    ['texto', 'Got it, start the interview'],
    ['corpus', 'Got it, continue the interview'],
  ] as const)('in English (%s), says the interview is in Portuguese before the first question, and translates nothing sent', async (formato, botao) => {
    await pessoa(formato);
    emIngles();
    const html = await abrir();
    const aviso = palavras(html).indexOf('The interview is in Portuguese');
    expect(aviso).toBeGreaterThan(-1);
    expect(palavras(html).indexOf(botao)).toBeGreaterThan(aviso);
    // The only way to the first question is under the notice.
    expect(tela(html).match(/<form/g)).toHaveLength(1);
    expect(tela(html)).toMatch(/lang="pt-BR"[^>]*>Lumen Inventada/);
    expect(tela(html)).toMatch(/lang="pt-BR"[^>]*>Reduzi o tempo do fechamento\./);
  });

  it.each([
    ['in Portuguese', 'ligado', 'pt'],
    ['with the lock closed', '', 'en'],
  ])('%s, there is no notice', async (_quando, trava, cookie) => {
    await pessoa('texto');
    vi.stubEnv('INGLES', trava);
    navegador.set(COOKIE_LINGUA, cookie);
    expect(palavras(await abrir())).not.toMatch(/interview is in|entrevista é em/);
  });
});

describe.skipIf(semBanco)('an import that fails', () => {
  const enviar = (texto: string) => {
    const form = new FormData();
    form.set('texto', texto);
    return enviarCurriculo(daPagina, { erro: null, texto: '' }, form);
  };
  const enviarArquivo = (conteudo?: string) => {
    const form = new FormData();
    if (conteudo !== undefined) form.set('corpus', new File([conteudo], 'corpus.json'));
    return enviarArquivoDoCorpus(daPagina, { erro: null, razao: null }, form);
  };

  it('says what went wrong by its code, and gives back what was typed', async () => {
    await pessoa();
    const longo = 'Trabalhei numa empresa inventada. '.repeat(10);
    expect(await enviar(' ')).toEqual({ erro: 'vazio', texto: ' ' });
    expect(await enviar('curto')).toEqual({ erro: 'curto', texto: 'curto' });
    expect(await enviar(longo)).toEqual({ erro: 'leitura', texto: longo });
  });

  it('says when it is the PDF that has too much text: it has to go before the pasted text is read', async () => {
    await pessoa();
    vi.mocked(importarCurriculo).mockRejectedValueOnce(new ErroImport('longo')).mockRejectedValueOnce(new ErroImport('longo'));
    const form = new FormData();
    form.set('pdf', new File(['%PDF-inventado'], 'cv.pdf'));
    expect(await enviarCurriculo(daPagina, { erro: null, texto: '' }, form)).toEqual({ erro: 'pdf_longo', texto: '' });
    expect(await enviar('longo')).toEqual({ erro: 'longo', texto: 'longo' });
  });

  it('for a Corpus file, also says why the check refused it', async () => {
    await pessoa();
    expect(await enviarArquivo()).toEqual({ erro: 'vazio', razao: null });
    expect(await enviarArquivo('x'.repeat(LIMITE_ARQUIVO + 1))).toEqual({ erro: 'grande_demais', razao: null });
    expect(await enviarArquivo('{}')).toEqual({ erro: 'recusado', razao: expect.stringContaining('não é um Corpus da Clio') });
  });
});
