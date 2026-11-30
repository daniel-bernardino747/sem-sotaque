// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { randomUUID } from 'node:crypto';

import { eq } from 'drizzle-orm';
import { prerender } from 'react-dom/static';
import { afterAll, afterEach, beforeEach, describe, expect, inject, it, vi } from 'vitest';

import { assinarConta } from '@/assinatura/falso';
import {
  apagarVaga,
  confirmarVaga,
  criarVaga,
  entrar,
  gravarLeitura,
  marcarEstagioDaLeitura,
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
// The model, fake: a call that never answers, so a reading that started stays running.
const chamar = vi.fn((_pedido: { etapa: string }) => new Promise<never>(() => {}));
vi.mock('@/llm/cliente', async (original) => ({ ...(await original<object>()), llm: () => ({ chamar }) }));

const { COOKIE_CONTA } = await import('@/conta/acesso');
const { COOKIE_LINGUA } = await import('@/lingua/servidor');
const { default: PaginaDasVagas } = await import('../vagas/page');

const semBanco = !inject('bancoDisponivel');
afterAll(fecharDb);
beforeEach(() => {
  navegador.clear();
  chamar.mockClear();
});
afterEach(() => vi.unstubAllEnvs());

/** An invented person, signed in, past the first consent. */
async function pessoa({ estado = 'interrogando', cobertura }: { estado?: t.EstadoSessao; cobertura: number }) {
  const r = await entrar({ provedor: 'github', idNoProvedor: `vagas-${randomUUID()}`, email: null, nome: 'Inventada' });
  if (r.tipo !== 'entrou') throw new Error(r.tipo);
  await assinarConta(r.conta.id);
  const { id } = (await sessaoDaConta(r.conta.id))!;
  await registrarConsentimento(id, 'v4');
  await db().update(t.sessoes).set({ estado }).where(eq(t.sessoes.id, id));
  await db().insert(t.plano).values({ sessaoId: id, cobertura });
  navegador.set(COOKIE_CONTA, r.acesso);
  return id;
}

const liberada = () => pessoa({ cobertura: 78 });
const travada = (estado: t.EstadoSessao = 'interrogando') => pessoa({ estado, cobertura: 34 });

async function vaga(sessaoId: string, cargo: string | null, empresa: string | null = 'Lumen Inventada') {
  await responderConsentimentoVagas(sessaoId, true);
  const r = await criarVaga(sessaoId, { texto: 'Lumen Inventada is hiring. Kafka.', empresa, cargo, link: null });
  if (r.tipo !== 'criada') throw new Error(r.tipo);
  return r.vaga.id;
}

const ler = (vagaId: string, lingua: 'en' | 'pt' | 'outra' = 'en') =>
  gravarLeitura(vagaId, {
    empresa: 'Lumen Inventada',
    cargo: 'Backend Engineer',
    senioridade: null,
    lingua,
    requisitos: [{ texto: 'Kafka', tipo: 'obrigatorio', accomplishmentIds: [] }],
    rascunhos: [],
  });

async function html(no: Parameters<typeof prerender>[0]): Promise<string> {
  const { prelude } = await prerender(no);
  return new Response(prelude).text();
}
const abrirLista = async () => html(await PaginaDasVagas());

/** Reads the app in English: the lock on, and the cookie. */
function emIngles() {
  vi.stubEnv('INGLES', 'ligado');
  navegador.set(COOKIE_LINGUA, 'en');
}

/** Only the screen, without the frame around it. */
const tela = (pagina: string) => /<main[\s\S]*<\/main>/.exec(pagina)![0];
const semTags = (trecho: string) => trecho.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
/** The links of the screen, and what each one says. */
const links = (pagina: string) =>
  [...tela(pagina).matchAll(/<a [^>]*?href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => [m[1], semTags(m[2])]);
/** The Vagas of the list, without the link to add one. */
const listadas = (pagina: string) => links(pagina).filter(([href]) => href !== '/casa/vagas/nova');

/** Everything the database holds of the person. */
async function guardado(id: string) {
  return {
    sessao: await db().select().from(t.sessoes).where(eq(t.sessoes.id, id)),
    vagas: await db().select().from(t.vagas).where(eq(t.vagas.sessaoId, id)),
    requisitos: await db().select().from(t.requisitos).where(eq(t.requisitos.sessaoId, id)),
    plano: await db().select().from(t.plano).where(eq(t.plano.sessaoId, id)),
    mensagens: await db().select().from(t.mensagens).where(eq(t.mensagens.sessaoId, id)),
    geracoes: await db().select().from(t.geracoes).where(eq(t.geracoes.sessaoId, id)),
    eventos: await db().select().from(t.eventos).where(eq(t.eventos.sessaoId, id)),
    chamadas: await db().select().from(t.chamadasLlm).where(eq(t.chamadasLlm.sessaoId, id)),
  };
}

describe.skipIf(semBanco)('the list of Vagas', () => {
  it('shows each Vaga with the situation the app already has, the newest first', async () => {
    const id = await liberada();
    const conferida = await vaga(id, 'Uma conferida');
    await ler(conferida);
    await confirmarVaga(id, conferida, { empresa: 'Lumen Inventada', cargo: 'Uma conferida', respostas: new Map() });
    const lida = await vaga(id, 'Uma lida');
    await ler(lida);
    const falhou = await vaga(id, 'Uma que falhou');
    await marcarEstagioDaLeitura(falhou, 'leitura_falhou');
    const lendo = await vaga(id, null, null);

    const pagina = await abrirLista();
    expect(listadas(pagina)).toEqual([
      [`/casa/vagas/${lendo}`, 'Vaga sem cargo Lendo a vaga'],
      [`/casa/vagas/${falhou}`, 'Uma que falhou Lumen Inventada Não consegui ler'],
      [`/casa/vagas/${lida}`, 'Uma lida Lumen Inventada Falta conferir'],
      [`/casa/vagas/${conferida}`, 'Uma conferida Lumen Inventada Conferida'],
    ]);
    expect(links(pagina)).toContainEqual(['/casa/vagas/nova', 'Achei uma vaga']);
  });

  it("shows only the account's own Vagas, and none that was erased", async () => {
    await vaga(await liberada(), 'Da outra pessoa');
    const id = await liberada();
    const minha = await vaga(id, 'A minha');
    await apagarVaga(id, await vaga(id, 'A que apaguei'));

    const pagina = await abrirLista();
    expect(listadas(pagina).map(([href]) => href)).toEqual([`/casa/vagas/${minha}`]);
    expect(pagina).not.toContain('Da outra pessoa');
  });

  it('with none yet, says so and offers the first', async () => {
    await liberada();
    const pagina = await abrirLista();
    expect(pagina).toContain('Nenhuma vaga ainda');
    expect(links(pagina)).toEqual([['/casa/vagas/nova', 'Achei uma vaga']]);
  });

  it.each([
    ['consentiu', '/casa/conversa', 'Começar pela sua carreira'],
    ['importou', '/casa/conversa', 'Continuar a conversa'],
    ['interrogando', '/casa/conversa', 'Continuar a conversa'],
    ['gerando', '/casa/curriculo', 'Ver o currículo'],
  ] as const)('before it opens (%s), says what is missing and goes on to %s: "%s"', async (estado, caminho, texto) => {
    await travada(estado);
    const pagina = await abrirLista();
    expect(pagina).toContain('As vagas ainda não liberaram');
    expect(pagina).toContain('Libera quando o seu currículo passar de 70% coberto ou o currículo geral ficar pronto');
    expect(semTags(tela(pagina))).toContain('34%');
    expect(links(pagina)).toEqual([[caminho, texto]]);
  });

  it('opening it writes nothing and calls no model: locked, open, or with a Vaga being read', async () => {
    const fechada = await travada();
    const antesFechada = await guardado(fechada);
    await abrirLista();
    expect(await guardado(fechada)).toEqual(antesFechada);

    const id = await liberada();
    await vaga(id, 'Sendo lida');
    const antes = await guardado(id);
    expect(antes.sessao[0].vagasLiberadasEm).toBeNull();
    await abrirLista();
    await abrirLista();
    expect(await guardado(id)).toEqual(antes);
    expect(chamar).not.toHaveBeenCalled();
  });

  it('in English, what the posting says keeps its own language', async () => {
    emIngles();
    const id = await liberada();
    await ler(await vaga(id, null));
    const pagina = await abrirLista();
    for (const texto of ['Jobs', 'I found a job', 'Not checked yet']) expect(pagina).toContain(texto);
    expect(pagina).not.toMatch(/Achei uma vaga|Falta conferir/);
    expect(pagina).toMatch(/<strong lang="en">Backend Engineer<\/strong>/);

    await liberada();
    expect(await abrirLista()).toContain('No jobs yet');
    await travada();
    expect(await abrirLista()).toContain('Jobs aren’t open yet');
  });

  it('with the lock off, is in Portuguese even with the cookie in English', async () => {
    emIngles();
    vi.stubEnv('INGLES', '');
    await liberada();
    const pagina = await abrirLista();
    expect(pagina).toContain('Nenhuma vaga ainda');
    expect(pagina).not.toContain('No jobs yet');
  });
});
