// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { randomUUID } from 'node:crypto';
import path from 'node:path';

import { eq, sql } from 'drizzle-orm';
import { prerender } from 'react-dom/static';
import { afterAll, beforeEach, describe, expect, inject, it, vi } from 'vitest';

import { planoVazio } from '@/avaliador';
import { assinarConta } from '@/assinatura/falso';
import {
  confirmarVaga,
  corpusDaSessao,
  criarVaga,
  entrar,
  gravarCabecalho,
  gravarImportacao,
  gravarLeitura,
  gravarPlano,
  registrarMensagem,
  responderConsentimentoVagas,
  sessaoDaConta,
} from '@/db';
import { db, fecharDb } from '@/db/client';
import * as t from '@/db/schema';
import { ESTADOS_SESSAO } from '@/db/schema';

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
// What could reach a model: opening an area starts none of it.
const modelo = vi.hoisted(() => ({ chamadas: 0 }));
vi.mock('@/llm/cliente', async (original) => ({
  ...(await original<object>()),
  llm: () => ({
    chamar: async () => {
      modelo.chamadas++;
      throw new Error('opening an area may not call the model');
    },
  }),
}));

const { COOKIE_CONTA } = await import('@/conta/acesso');
const { CAMINHO, ITENS_DO_MENU } = await import('../_menu');

const semBanco = !inject('bancoDisponivel');
afterAll(fecharDb);
beforeEach(() => {
  navegador.clear();
  modelo.chamadas = 0;
});

/** The areas of the menu, and the Conta at the top. */
const AREAS = [...ITENS_DO_MENU, 'conta'] as const;
/** Past the consent, where the menu shows. */
const ESTADOS = ESTADOS_SESSAO.filter((e) => e !== 'novo');

async function abrir(area: (typeof AREAS)[number]): Promise<string> {
  const { default: Pagina } = await import(/* @vite-ignore */ path.join(process.cwd(), 'src/app', CAMINHO[area], 'page.tsx'));
  const { prelude } = await prerender(await Pagina({ searchParams: Promise.resolve({}) }));
  return new Response(prelude).text();
}

/** Everything in the database about a session, whatever the table. */
async function retrato(sessaoId: string) {
  const tabelas = await db().execute<{ nome: string }>(
    sql`select table_name as nome from information_schema.columns where table_schema = 'public' and column_name = 'sessao_id'`,
  );
  const linhas: Record<string, unknown> = {
    sessoes: await db().select().from(t.sessoes).where(eq(t.sessoes.id, sessaoId)),
    // With the Metrics, which have no session of their own.
    corpus: await corpusDaSessao(sessaoId),
  };
  for (const { nome } of tabelas) {
    linhas[nome] = await db().execute(sql`select t::text from ${sql.identifier(nome)} t where sessao_id = ${sessaoId} order by 1`);
  }
  return linhas;
}

/** An invented person, signed in, with a story, no date on the Vagas, and a plan that would open them. */
async function pessoa(estado: (typeof ESTADOS)[number]) {
  const r = await entrar({ provedor: 'github', idNoProvedor: `menu-${randomUUID()}`, email: null, nome: 'Inventada' });
  if (r.tipo !== 'entrou') throw new Error(r.tipo);
  await assinarConta(r.conta.id);
  const { id } = (await sessaoDaConta(r.conta.id))!;
  const mudar = (campos: Partial<typeof t.sessoes.$inferInsert>) => db().update(t.sessoes).set(campos).where(eq(t.sessoes.id, id));
  await mudar({ estado: 'consentiu', consentiuEm: new Date(), textoConsentimentoVersao: 'v4' });
  if (estado !== 'consentiu') {
    await gravarImportacao(id, {
      formato: 'texto',
      textoExtraido: 'Loja Inventada — Dev',
      corpus: {
        affiliations: [{ ref: 'a1', organizacao: 'Loja Inventada', cargo: 'Dev', periodoOriginal: '2019 – 2021', stack: [] }],
        accomplishments: [{ ref: 'c1', affiliationRef: 'a1', tipo: 'engineering', enunciado: 'Fiz o painel de pedidos' }],
        linhas: [],
      },
    });
  }
  if (!['consentiu', 'importou'].includes(estado)) {
    const [historia] = (await corpusDaSessao(id)).accomplishments;
    await gravarPlano(id, { ...planoVazio(), cobertura: 80, assunto: { tipo: 'accomplishment', id: historia.id, objetivo: [], desde: 0 } });
    // A turn cut short: a question is owed, and only the chat itself may ask for it.
    await registrarMensagem(id, { papel: 'assistente', conteudo: 'Quantos pedidos por dia?' });
    await registrarMensagem(id, { papel: 'pessoa', conteudo: 'uns 40' });
    await responderConsentimentoVagas(id, true);
    const criada = await criarVaga(id, { texto: 'Acme Inventada: Kafka.', empresa: null, cargo: null, link: null });
    if (criada.tipo !== 'criada') throw new Error(criada.tipo);
    await gravarLeitura(criada.vaga.id, { empresa: 'Acme Inventada', cargo: 'Dev', senioridade: null, lingua: 'en', requisitos: [], rascunhos: [] });
    // With the header, nothing but the screen keeps a generation from starting.
    await gravarCabecalho(id, { nome: 'Ada Teste', email: 'ada@example.com', linkedin: 'linkedin.com/in/ada-teste', github: null, local: 'Recife, Brazil' });
    await confirmarVaga(id, criada.vaga.id, { empresa: 'Acme Inventada', cargo: 'Dev', respostas: new Map() });
  }
  // The date that #24 stopped the screens from writing.
  await mudar({ estado, vagasLiberadasEm: null });
  navegador.set(COOKIE_CONTA, r.acesso);
  return id;
}

/**
 * What the server does. As before, there are two exceptions, and neither
 * happens here: the résumé's page resumes a generation the server lost
 * (`curriculo.test.ts`), and, in the browser, the chat asks for a question it
 * is owed (`continuarAoAbrir`).
 */
describe.skipIf(semBanco)('the menu only opens the areas (V6)', () => {
  it.each(ESTADOS)('%s: opening every area, twice, writes nothing and calls no model', async (estado) => {
    const id = await pessoa(estado);
    const antes = await retrato(id);
    for (const area of [...AREAS, ...AREAS]) {
      expect(await abrir(area), area).toContain('<main');
      expect(await retrato(id), area).toEqual(antes);
    }
    // What a screen might have left running.
    await new Promise((r) => setTimeout(r, 300));
    expect(await retrato(id)).toEqual(antes);
    expect(modelo.chamadas).toBe(0);
  });
});
