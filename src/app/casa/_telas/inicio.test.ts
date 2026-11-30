// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { randomUUID } from 'node:crypto';

import { eq } from 'drizzle-orm';
import { prerender } from 'react-dom/static';
import { afterAll, afterEach, beforeEach, describe, expect, inject, it, vi } from 'vitest';

import { AVISO_DO_NOME } from '@/app/nome';
import { VIEWPORT_CLARO } from '@/app/_visual/viewport';
import { assinarConta } from '@/assinatura/falso';
import { planoVazio, type Assunto } from '@/avaliador/plano';
import { AVISO_DA_POLITICA } from '@/conteudo/consentimento';
import {
  criarAccomplishment,
  criarGeracao,
  criarVaga,
  entrar,
  gravarCabecalho,
  gravarPlano,
  registrarConsentimento,
  responderConsentimentoVagas,
  sessaoDaConta,
} from '@/db';
import { db, fecharDb } from '@/db/client';
import * as t from '@/db/schema';

/** The browser's cookies, as `next/headers` would read them in a request. */
const navegador = new Map<string, string>();
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (nome: string) => (navegador.has(nome) ? { name: nome, value: navegador.get(nome) } : undefined),
  }),
}));
// `connection()` marks a page as per request; outside a request it throws.
vi.mock('next/server', async (original) => ({ ...(await original<object>()), connection: async () => {} }));
vi.mock('next/navigation', async (original) => ({ ...(await original<object>()), useRouter: () => ({ refresh() {} }) }));
// The model, fake: a call that never answers, so whatever started stays running.
const chamar = vi.fn((_pedido: { etapa: string }) => new Promise<never>(() => {}));
vi.mock('@/llm/cliente', async (original) => ({ ...(await original<object>()), llm: () => ({ chamar }) }));

const { COOKIE_CONTA } = await import('@/conta/acesso');
const { COOKIE_LINGUA } = await import('@/lingua/servidor');
const { default: PaginaDaCasa, generateViewport } = await import('../page');

const semBanco = !inject('bancoDisponivel');
afterAll(fecharDb);
beforeEach(() => {
  navegador.clear();
  chamar.mockClear();
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

interface Quem {
  estado?: t.EstadoSessao;
  cobertura?: number;
  /** Stories with no result yet. */
  abertas?: number;
  assunto?: Assunto | null;
  texto?: string;
}

/** An invented person, signed in, subscribed and past the consent. */
async function pessoa({ estado = 'interrogando', cobertura, abertas = 0, assunto = null, texto = 'v4' }: Quem = {}) {
  const r = await entrar({ provedor: 'github', idNoProvedor: `inicio-${randomUUID()}`, email: null, nome: 'Inventada' });
  if (r.tipo !== 'entrou') throw new Error(r.tipo);
  await assinarConta(r.conta.id);
  const { id } = (await sessaoDaConta(r.conta.id))!;
  await registrarConsentimento(id, texto);
  await db().update(t.sessoes).set({ estado }).where(eq(t.sessoes.id, id));
  for (let i = 0; i < abertas; i++) await criarAccomplishment(id, { tipo: 'engineering', enunciado: `História inventada ${i}.` });
  if (cobertura !== undefined) await gravarPlano(id, { ...planoVazio(), cobertura, assunto });
  navegador.set(COOKIE_CONTA, r.acesso);
  return id;
}

async function vaga(sessaoId: string, cargo: string) {
  await responderConsentimentoVagas(sessaoId, true);
  const r = await criarVaga(sessaoId, { texto: 'Lumen Inventada is hiring. Kafka.', empresa: 'Lumen Inventada', cargo, link: null });
  if (r.tipo !== 'criada') throw new Error(r.tipo);
  return r.vaga.id;
}

async function abrir(): Promise<string> {
  const { prelude } = await prerender(await PaginaDaCasa({ searchParams: Promise.resolve({}) }));
  return new Response(prelude).text();
}

/** Only the screen, without the frame around it. */
const tela = (pagina: string) => /<main[\s\S]*<\/main>/.exec(pagina)![0];
const semTags = (trecho: string) => trecho.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
/** What the screen says. */
const texto = (pagina: string) => semTags(tela(pagina));
/** The links of the screen, and what each one says. */
const links = (pagina: string) =>
  [...tela(pagina).matchAll(/<a [^>]*?href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => [m[1], semTags(m[2])]);
/** The links in green: one at most. */
const principais = (pagina: string) =>
  [...tela(pagina).matchAll(/<a [^>]*class="[^"]*c-primario[^"]*"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => semTags(m[1]));
const botoes = (pagina: string) => [...tela(pagina).matchAll(/<button[^>]*>([\s\S]*?)<\/button>/g)].map((m) => semTags(m[1]));

/** What Início could write of the person. */
async function guardado(id: string) {
  return {
    sessao: await db().select().from(t.sessoes).where(eq(t.sessoes.id, id)),
    plano: await db().select().from(t.plano).where(eq(t.plano.sessaoId, id)),
    decisoes: await db().select().from(t.decisoesAvaliador).where(eq(t.decisoesAvaliador.sessaoId, id)),
    accomplishments: await db().select().from(t.accomplishments).where(eq(t.accomplishments.sessaoId, id)),
    vagas: await db().select().from(t.vagas).where(eq(t.vagas.sessaoId, id)),
    mensagens: await db().select().from(t.mensagens).where(eq(t.mensagens.sessaoId, id)),
    geracoes: await db().select().from(t.geracoes).where(eq(t.geracoes.sessaoId, id)),
    eventos: await db().select().from(t.eventos).where(eq(t.eventos.sessaoId, id)),
    chamadas: await db().select().from(t.chamadasLlm).where(eq(t.chamadasLlm.sessaoId, id)),
  };
}

const CONTINUAR = ['/casa/conversa', 'Continuar a conversa'];
const ACHEI = ['/casa/vagas/nova', 'Achei uma vaga'];
const OFERTA: Assunto = { tipo: 'oferta', id: 'oferta', objetivo: [], desde: 0 };

describe.skipIf(semBanco)('Início', () => {
  it('with nothing told yet, starts with the career, and Clio is there', async () => {
    await pessoa({ estado: 'consentiu' });
    const pagina = await abrir();
    expect(texto(pagina)).toContain('Comece pela sua carreira');
    expect(links(pagina)).toEqual([['/casa/conversa', 'Começar pela sua carreira']]);
    expect(tela(pagina)).toContain('clio-rosto');
    expect(texto(pagina)).toContain('Currículo coberto 0%');
    expect(botoes(pagina)).toEqual([]);
  });

  it('in the middle of the conversation, goes on with it', async () => {
    await pessoa({ cobertura: 34, abertas: 2 });
    const pagina = await abrir();
    expect(principais(pagina)).toEqual(['Continuar a conversa']);
    expect(links(pagina)).toEqual([CONTINUAR]);
    for (const trecho of ['Próximo passo', 'O seu currículo sai quando a conversa terminar.', '2 coisas ainda abertas na conversa.', '34%']) {
      expect(texto(pagina)).toContain(trecho);
    }
  });

  it('with the Vagas open, a Vaga comes first, and the conversation after', async () => {
    await pessoa({ cobertura: 78, abertas: 1 });
    const pagina = await abrir();
    expect(principais(pagina)).toEqual(['Achei uma vaga']);
    expect(links(pagina)).toEqual([ACHEI, CONTINUAR]);
    expect(texto(pagina)).toContain('1 coisa ainda aberta na conversa.');
  });

  it('with the first résumé owed, leads to it and opens no conversation', async () => {
    await pessoa({ estado: 'gerando', cobertura: 34, abertas: 2 });
    const pagina = await abrir();
    expect(links(pagina)).toEqual([['/casa/curriculo', 'Ver o currículo']]);
    expect(botoes(pagina)).toEqual([]);
    expect(texto(pagina)).not.toContain('na conversa.');
  });

  it('once it ended, offers the conversation only with something to go back to', async () => {
    await pessoa({ estado: 'pronto', cobertura: 78 });
    expect(links(await abrir())).toEqual([ACHEI]);
    await pessoa({ estado: 'pronto', cobertura: 78, abertas: 1 });
    expect(links(await abrir())).toEqual([ACHEI, CONTINUAR]);
    // "Contar algo novo" left a question waiting, with nothing else open.
    await pessoa({ estado: 'encerrado', cobertura: 78, assunto: { tipo: 'novo', id: 'x', objetivo: [], desde: 0 } });
    expect(links(await abrir())).toEqual([ACHEI, CONTINUAR]);
  });

  it.each([
    ['the offer to stop', OFERTA],
    ['a record already answered', { ...OFERTA, tipo: 'accomplishment', id: randomUUID() }],
    ["a company's block", { ...OFERTA, tipo: 'affiliation', id: randomUUID() }],
  ] as const)('the subject the interrogation ended on is nothing to go back to: %s', async (_qual, assunto) => {
    await pessoa({ estado: 'pronto', cobertura: 78, assunto });
    expect(links(await abrir())).toEqual([ACHEI]);
  });

  it.each(['interrogando', 'pronto', 'encerrado'] as const)('"Contar algo novo" is still here (%s)', async (estado) => {
    await pessoa({ estado, cobertura: 78 });
    expect(botoes(await abrir())).toEqual(['Contar algo novo']);
  });

  // Only until #29: the link to a stopped conversation comes back here.
  it('until the stopped Conversa has its own screen, a button still reopens what is open', async () => {
    await pessoa({ estado: 'pronto', cobertura: 78, abertas: 1 });
    expect(botoes(await abrir())).toEqual(['Voltar ao que ficou aberto', 'Contar algo novo']);
    // The interrogation ended on the offer to stop: the link would show it again, and only the button moves on.
    await pessoa({ estado: 'pronto', cobertura: 78, abertas: 1, assunto: OFERTA });
    expect(botoes(await abrir())).toEqual(['Voltar ao que ficou aberto', 'Contar algo novo']);
  });

  it('shows the last 3 Vagas, only of the account, and the way to all of them', async () => {
    await vaga(await pessoa({ cobertura: 78 }), 'Da outra pessoa');
    const id = await pessoa({ cobertura: 78 });
    expect(texto(await abrir())).not.toContain('Vagas recentes');
    const ids: string[] = [];
    for (const cargo of ['Uma', 'Duas', 'Três', 'Quatro']) ids.unshift(await vaga(id, cargo));

    const pagina = await abrir();
    expect(links(pagina).slice(2)).toEqual([
      ['/casa/vagas', 'Ver todas'],
      [`/casa/vagas/${ids[0]}`, 'Quatro Lumen Inventada Lendo a vaga'],
      [`/casa/vagas/${ids[1]}`, 'Três Lumen Inventada Lendo a vaga'],
      [`/casa/vagas/${ids[2]}`, 'Duas Lumen Inventada Lendo a vaga'],
    ]);
    expect(pagina).not.toContain('Da outra pessoa');
  });

  it('opening it writes nothing, starts no generation or reading, and calls no model', async () => {
    const id = await pessoa({ estado: 'pronto', cobertura: 34, abertas: 2 });
    // Open by the rule, with no date yet, and a generation and a reading the server lost.
    await db().update(t.plano).set({ cobertura: 78 }).where(eq(t.plano.sessaoId, id));
    const topo = { nome: 'Ada Teste', email: 'ada@example.com', linkedin: 'linkedin.com/in/ada', github: null, local: 'Recife, Brazil' };
    await gravarCabecalho(id, topo);
    expect(await criarGeracao(id)).not.toBeNull();
    await vaga(id, 'Sendo lida');
    const antes = await guardado(id);
    expect(antes.sessao[0].vagasLiberadasEm).toBeNull();

    expect(links(await abrir())).toContainEqual(ACHEI);
    await abrir();
    // Either one would start in the background.
    await new Promise((fim) => setTimeout(fim, 200));
    expect(await guardado(id)).toEqual(antes);
    expect(chamar).not.toHaveBeenCalled();
  });

  it('announces the new name and the new policy, in the same words and until the same dates', async () => {
    // A new person each time: signing in does not last until the last date.
    const avisosEm = async (data: string) => {
      vi.useFakeTimers({ toFake: ['Date'], now: new Date(data) });
      const id = await pessoa({ cobertura: 34, texto: 'v3' });
      await db().update(t.sessoes).set({ createdAt: new Date('2026-11-01T12:00:00Z') }).where(eq(t.sessoes.id, id));
      return [...tela(await abrir()).matchAll(/<(\w+) [^>]*role="note"[^>]*>([\s\S]*?)<\/\1>/g)].map((m) => [
        m[0].includes('lang="pt-BR"'),
        semTags(m[2]),
      ]);
    };
    expect(await avisosEm('2026-11-13T02:59:59Z')).toEqual([
      [true, AVISO_DO_NOME],
      [true, `${AVISO_DA_POLITICA} Ler a política`],
    ]);
    expect(await avisosEm('2026-11-13T03:00:00Z')).toEqual([[true, AVISO_DO_NOME]]);
    expect(await avisosEm('2027-01-01T03:00:00Z')).toEqual([]);
  });

  it('MODO=local has neither notice', async () => {
    vi.stubEnv('MODO', 'local');
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-11-12T12:00:00Z') });
    expect(await abrir()).not.toContain('role="note"');
  });

  it('is on the new frame, marked in the menu; the consent and the paywall stay on the old one', async () => {
    const id = await pessoa({ cobertura: 34 });
    expect(await abrir()).toMatch(/<a (?=[^>]*href="\/casa")(?=[^>]*aria-current="page")/);
    expect(await generateViewport()).toEqual(VIEWPORT_CLARO);

    await db().update(t.sessoes).set({ estado: 'novo', textoConsentimentoVersao: null }).where(eq(t.sessoes.id, id));
    expect(await abrir()).not.toContain('clio-app');
    expect(await generateViewport()).toEqual({});

    const semAssinar = await entrar({ provedor: 'github', idNoProvedor: `inicio-${randomUUID()}`, email: null, nome: 'Inventada' });
    if (semAssinar.tipo !== 'entrou') throw new Error(semAssinar.tipo);
    navegador.set(COOKIE_CONTA, semAssinar.acesso);
    expect(await abrir()).not.toContain('clio-app');
    expect(await generateViewport()).toEqual({});
  });

  it('in English, says everything in English, and only with the lock open', async () => {
    navegador.set(COOKIE_LINGUA, 'en');
    await pessoa({ cobertura: 78, abertas: 2 });
    vi.stubEnv('INGLES', '');
    expect(texto(await abrir())).toContain('Sua carreira, em inglês');

    vi.stubEnv('INGLES', 'ligado');
    const pagina = texto(await abrir());
    for (const trecho of [
      'Your career, in English',
      'Next step',
      'Found a job?',
      'I found a job',
      'Continue the interview',
      '2 things still open in the interview.',
      'Add something new',
      'Résumé coverage',
    ]) {
      expect(pagina).toContain(trecho);
    }
    expect(pagina).not.toMatch(/carreira|conversa|vaga|Currículo|Contar/i);
  });
});
