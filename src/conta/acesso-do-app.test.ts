// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { randomUUID } from 'node:crypto';
import { globSync } from 'node:fs';
import path from 'node:path';

import { eq, sql } from 'drizzle-orm';
import { afterAll, beforeEach, describe, expect, inject, it, vi } from 'vitest';

import { assinarConta, daAssinatura } from '@/assinatura/falso';
import { tratarEvento } from '@/assinatura/webhook';
import {
  confirmarVaga as gravarConfirmacao,
  corpusDaSessao,
  criarGeracao,
  criarVaga,
  entrar,
  entregarSelection,
  gravarCabecalho,
  gravarImportacao,
  gravarLeitura,
  gravarTentativa,
  responderConsentimentoVagas,
  sessaoDaConta,
} from '@/db';
import { db, fecharDb } from '@/db/client';
import * as t from '@/db/schema';
import sample from '@/render/__fixtures__/sample-selection.json';

/** The browser's cookies, as `next/headers` would read them in a request. */
const navegador = new Map<string, string>();
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (nome: string) => (navegador.has(nome) ? { name: nome, value: navegador.get(nome) } : undefined),
    delete: () => {},
  }),
}));
// `connection()` marks a page as per request; outside a request it throws.
vi.mock('next/server', async (original) => ({ ...(await original<object>()), connection: async () => {} }));
// What could reach a model: none of it may even start.
const modelo = vi.hoisted(() => ({ chamadas: 0 }));
vi.mock('@/llm/cliente', async (original) => ({
  ...(await original<object>()),
  llm: () => ({
    chamar: async () => {
      modelo.chamadas++;
      throw new Error('no access test may call the model');
    },
  }),
}));

const { COOKIE_CONTA } = await import('./acesso');
const acoes = await import('@/app/casa/acoes');

const semBanco = !inject('bancoDisponivel');
afterAll(fecharDb);
beforeEach(() => {
  navegador.clear();
  modelo.chamadas = 0;
});

/** What the routes and the actions are asked about. */
interface Ids {
  /** The session the page was made for. */
  pagina: string;
  vaga: string;
  experiencia: string;
  historia: string;
}

const pedido = (daPagina: string) =>
  new Request('http://localhost:3000/', { method: 'POST', body: JSON.stringify({ tipo: 'continuar', daPagina }) });
const PASTA = path.join(process.cwd(), 'src/app/casa');
/** Every screen and route under `/casa`, as it is on the disk. */
const ARQUIVOS = globSync('**/{page.tsx,route.ts}', { cwd: PASTA }).map((a) => a.replaceAll('\\', '/'));

/** Asks for a screen or a route with these ids in its address. */
async function pedir(arquivo: string, ids: Ids): Promise<unknown> {
  const modulo = await import(/* @vite-ignore */ path.join(PASTA, arquivo));
  const params = Promise.resolve({ id: ids.vaga, experiencia: ids.experiencia, historia: ids.historia });
  if (modulo.default) return modulo.default({ params, searchParams: Promise.resolve({}) });
  return modulo.POST ? modulo.POST(pedido(ids.pagina), { params }) : modulo.GET(new Request('http://localhost:3000/'), { params });
}

/** These answer a script, so they say it with a status. */
const COM_STATUS = ['chat/route.ts', 'vagas/[id]/chat/route.ts', 'fim/route.ts'];
/** Open without a subscription and before the consent (V3), or with the home's own screens. */
const SEM_PORTAO = ['page.tsx', 'conta/page.tsx', 'exportar/page.tsx', 'exportar/arquivo/route.ts'];
/** Only in `MODO=local`. */
const SO_LOCAL = ['configuracao/page.tsx'];
const COM_PORTAO = ARQUIVOS.filter((a) => ![...SEM_PORTAO, ...SO_LOCAL].includes(a));

const nada = () => new FormData();
const form = (campos: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(campos)) f.set(k, v);
  return f;
};
const CABECALHO = { nome: 'Ada Teste', email: 'ada@example.com', linkedin: 'linkedin.com/in/ada-teste', local: 'Recife, Brazil' };
const INICIAL = { erro: null, valores: {} };

/** Each action that asks for the subscription, with a form it reads. */
const ACOES: Record<string, (ids: Ids) => Promise<unknown>> = {
  aceitarConsentimento: (ids) => acoes.aceitarConsentimento(ids.pagina, form({ aceito: 'sim' })),
  aceitarTudo: (ids) => acoes.aceitarTudo(ids.pagina, form({ aceito: 'sim' })),
  reaceitarConsentimento: (ids) => acoes.reaceitarConsentimento(ids.pagina, form({ resposta: 'sim' })),
  enviarCurriculo: (ids) => acoes.enviarCurriculo(ids.pagina, { erro: null, texto: '' }, form({ texto: 'Loja Inventada — Dev. '.repeat(20) })),
  enviarArquivoDoCorpus: (ids) => acoes.enviarArquivoDoCorpus(ids.pagina, { erro: null, razao: null }, nada()),
  comecarPerguntas: (ids) => acoes.comecarPerguntas(ids.pagina),
  terminar: (ids) => acoes.terminar(ids.pagina),
  continuarConversa: (ids) => acoes.continuarConversa(ids.pagina, nada()),
  contarAlgo: (ids) => acoes.contarAlgo(ids.pagina, nada()),
  enviarCabecalho: (ids) => acoes.enviarCabecalho(ids.pagina, INICIAL, form(CABECALHO)),
  gerarDeNovo: (ids) => acoes.gerarDeNovo(ids.pagina),
  tentarDeNovo: (ids) => acoes.tentarDeNovo(ids.pagina),
  enviarIndicacoes: (ids) => acoes.enviarIndicacoes(ids.pagina, { erro: null, enviados: 0, valores: {} }, form({ nome: 'Beto', contato: 'beto' })),
  enviarOpiniao: (ids) => acoes.enviarOpiniao(ids.pagina, { erro: null, enviados: 0, valores: {} }, form({ depoimento: 'Gostei' })),
  responderVagas: (ids) => acoes.responderVagas(ids.pagina, form({ resposta: 'nao' })),
  colarVaga: (ids) => acoes.colarVaga(ids.pagina, INICIAL, form({ texto: 'Another invented company is hiring. '.repeat(20) })),
  lerDeNovo: (ids) => acoes.lerDeNovo(ids.pagina, ids.vaga),
  confirmarVaga: (ids) => acoes.confirmarVaga(ids.pagina, ids.vaga, INICIAL, form({ empresa: 'Outra', cargo: 'Outro' })),
  apagarVaga: (ids) => acoes.apagarVaga(ids.pagina, ids.vaga),
  gerarParaAVaga: (ids) => acoes.gerarParaAVaga(ids.pagina, ids.vaga),
  enviarCabecalhoDaVaga: (ids) => acoes.enviarCabecalhoDaVaga(ids.pagina, ids.vaga, INICIAL, form(CABECALHO)),
  tentarDeNovoNaVaga: (ids) => acoes.tentarDeNovoNaVaga(ids.pagina, ids.vaga),
  conversarSobreAVaga: (ids) => acoes.conversarSobreAVaga(ids.pagina, ids.vaga),
};
/** The ones about a Vaga: another account's id must reach nothing of hers. */
const DA_VAGA = [
  'lerDeNovo',
  'confirmarVaga',
  'apagarVaga',
  'gerarParaAVaga',
  'enviarCabecalhoDaVaga',
  'tentarDeNovoNaVaga',
  'conversarSobreAVaga',
];
/** The Conta's, the paywall's and `MODO=local`'s: their own rules are in `conta.test.ts`, `assinar.test.ts` and `configuracao.test.ts`. */
const OUTRAS_REGRAS = ['abriuOLink', 'sairDaConta', 'assinar', 'gerirAssinatura', 'mudarLeitura', 'apagarDados', 'salvarConfiguracao'];

/** How a request ended: where it sent, its status, or that it opened. */
async function fim(promessa: Promise<unknown>): Promise<string> {
  try {
    const r = await promessa;
    return r instanceof Response ? String(r.status) : 'opened';
  } catch (erro) {
    const digest = (erro as { digest?: string }).digest;
    if (digest?.startsWith('NEXT_REDIRECT')) return `redirect ${digest.split(';')[2]}`;
    if (digest === 'NEXT_HTTP_ERROR_FALLBACK;404') return '404';
    throw erro;
  }
}

/**
 * An invented person with a story, the header, and a confirmed Vaga. The general
 * résumé and the Vaga's have a Version with its PDF, and then one that failed.
 */
async function pessoa() {
  const r = await entrar({ provedor: 'github', idNoProvedor: `acesso-${randomUUID()}`, email: null, nome: 'Inventada' });
  if (r.tipo !== 'entrou') throw new Error(r.tipo);
  const assinatura = await assinarConta(r.conta.id);
  const { id } = (await sessaoDaConta(r.conta.id))!;
  await db().update(t.sessoes).set({ estado: 'consentiu', consentiuEm: new Date(), textoConsentimentoVersao: 'v4' }).where(eq(t.sessoes.id, id));
  await gravarImportacao(id, {
    formato: 'texto',
    textoExtraido: 'Loja Inventada — Dev',
    corpus: {
      affiliations: [{ ref: 'a1', organizacao: 'Loja Inventada', cargo: 'Dev', periodoOriginal: '2019 – 2021', stack: [] }],
      accomplishments: [{ ref: 'c1', affiliationRef: 'a1', tipo: 'engineering', enunciado: 'Fiz o painel de pedidos' }],
      linhas: [],
    },
  });
  await db().update(t.sessoes).set({ estado: 'pronto', vagasLiberadasEm: new Date() }).where(eq(t.sessoes.id, id));
  await responderConsentimentoVagas(id, true);
  const criada = await criarVaga(id, { texto: 'Acme Inventada is hiring.', empresa: null, cargo: null, link: null });
  if (criada.tipo !== 'criada') throw new Error(criada.tipo);
  await gravarLeitura(criada.vaga.id, { empresa: 'Acme Inventada', cargo: 'Dev', senioridade: null, lingua: 'en', requisitos: [], rascunhos: [] });
  await gravarConfirmacao(id, criada.vaga.id, { empresa: 'Acme Inventada', cargo: 'Dev', respostas: new Map() });
  await gravarCabecalho(id, { nome: 'Ada Teste', email: 'ada@example.com', linkedin: 'linkedin.com/in/ada-teste', github: null, local: 'Recife, Brazil' });
  const corpus = await corpusDaSessao(id);
  for (const vagaId of [null, criada.vaga.id]) {
    const pronta = (await criarGeracao(id, vagaId))!;
    const json = structuredClone(sample);
    const selectionId = await gravarTentativa(id, pronta.id, { json, tentativa: 1, violacoes: {}, aprovada: true, pdf: Buffer.from('%PDF-fake'), medida: {} });
    await entregarSelection(id, pronta.id, { selectionId, revisar: false, evento: {} });
    const falhou = (await criarGeracao(id, vagaId))!;
    await db().update(t.geracoes).set({ erro: 'inventado', iniciadaEm: new Date(), terminadaEm: new Date() }).where(eq(t.geracoes.id, falhou.id));
  }
  const ids: Ids = { pagina: id, vaga: criada.vaga.id, experiencia: corpus.affiliations[0].id, historia: corpus.accomplishments[0].id };
  return { acesso: r.acesso, id, ids, assinatura };
}
type Pessoa = Awaited<ReturnType<typeof pessoa>>;

/** Stripe ended the subscription and the webhook wrote it. */
async function semAssinatura({ assinatura: { ids, stripe } }: Pessoa) {
  stripe.assinaturas.set(ids.sub, { ...stripe.assinaturas.get(ids.sub)!, status: 'canceled' });
  await tratarEvento(daAssinatura('customer.subscription.deleted', ids), stripe);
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

/** Asks, and checks that nothing was written about `dona` and no model was called. */
async function semEfeito(dona: Pessoa, pedir: () => Promise<unknown>): Promise<string> {
  const antes = await retrato(dona.id);
  const como = await fim(pedir());
  expect(await retrato(dona.id)).toEqual(antes);
  expect(modelo.chamadas).toBe(0);
  return como;
}

it('every screen, route and action is in one of the lists: a new one needs its access here', () => {
  expect(ARQUIVOS).toHaveLength(18);
  expect(ARQUIVOS).toEqual(expect.arrayContaining([...SEM_PORTAO, ...SO_LOCAL, ...COM_STATUS]));
  const exportadas = Object.entries(acoes).filter(([, acao]) => typeof acao === 'function').map(([nome]) => nome);
  expect([...Object.keys(ACOES), ...OUTRAS_REGRAS].sort()).toEqual(exportadas.sort());
});

describe.skipIf(semBanco)('signed out', () => {
  it.each([...COM_PORTAO, ...SEM_PORTAO])('%s opens nothing', async (arquivo) => {
    const dona = await pessoa();
    expect(await semEfeito(dona, () => pedir(arquivo, dona.ids))).toBe(COM_STATUS.includes(arquivo) ? '401' : 'redirect /entrar');
  });

  it.each(Object.keys(ACOES))('%s goes to /entrar and changes nothing', async (nome) => {
    const dona = await pessoa();
    expect(await semEfeito(dona, () => ACOES[nome](dona.ids))).toBe('redirect /entrar');
  });
});

describe.skipIf(semBanco)('without a subscription', () => {
  async function semAcesso() {
    const p = await pessoa();
    navegador.set(COOKIE_CONTA, p.acesso);
    await semAssinatura(p);
    return p;
  }

  it.each(COM_PORTAO)('%s goes to the home, which shows the paywall', async (arquivo) => {
    const p = await semAcesso();
    expect(await semEfeito(p, () => pedir(arquivo, p.ids))).toBe(COM_STATUS.includes(arquivo) ? '402' : 'redirect /casa');
  });

  it.each(Object.keys(ACOES))('%s goes to the home and changes nothing', async (nome) => {
    const p = await semAcesso();
    // Only here does it end the interview: anywhere else, it goes home for everyone.
    if (nome === 'terminar') await db().update(t.sessoes).set({ estado: 'interrogando' }).where(eq(t.sessoes.id, p.id));
    expect(await semEfeito(p, () => ACOES[nome](p.ids))).toBe('redirect /casa');
  });
});

describe.skipIf(semBanco)("with another account's ids", () => {
  it.each(COM_PORTAO.filter((a) => /\[\w+\]/.test(a)))('%s is a 404', async (arquivo) => {
    const dona = await pessoa();
    const outra = await pessoa();
    navegador.set(COOKIE_CONTA, outra.acesso);
    // From this account's own page: it is about the ids.
    expect(await semEfeito(dona, () => pedir(arquivo, { ...dona.ids, pagina: outra.id }))).toBe('404');
  });

  it('the owner opens the same addresses, so a 404 is about the account', async () => {
    const dona = await pessoa();
    navegador.set(COOKIE_CONTA, dona.acesso);
    for (const arquivo of ['vagas/[id]/page.tsx', 'curriculo/[experiencia]/page.tsx', 'curriculo/[experiencia]/[historia]/page.tsx']) {
      expect(await fim(pedir(arquivo, dona.ids)), arquivo).toBe('opened');
    }
    for (const arquivo of ['vagas/[id]/pdf/route.ts', 'pdf/route.ts']) expect(await fim(pedir(arquivo, dona.ids)), arquivo).toBe('200');
  });

  it.each(DA_VAGA)('%s changes nothing of hers', async (nome) => {
    const dona = await pessoa();
    const outra = await pessoa();
    navegador.set(COOKIE_CONTA, outra.acesso);
    expect(await semEfeito(dona, () => ACOES[nome]({ ...dona.ids, pagina: outra.id }))).toMatch(/^redirect \/casa/);
  });
});

/** Each consent a person can still owe (`antesDaCasa`). */
const DEVENDO = {
  'the first one': { estado: 'novo', consentiuEm: null, textoConsentimentoVersao: null },
  'the whole one, after the free round': { textoConsentimentoVersao: 'rodada-v1' },
  'the new text of v1': { estado: 'interrogando', textoConsentimentoVersao: 'v1' },
} satisfies Record<string, Partial<typeof t.sessoes.$inferInsert>>;

describe.skipIf(semBanco).each(Object.entries(DEVENDO))('a screen before the consent: %s', (_qual, campos) => {
  it.each(COM_PORTAO.filter((a) => a.endsWith('page.tsx') || a.endsWith('pdf/route.ts')))('%s goes to the home, which shows it', async (arquivo) => {
    const p = await pessoa();
    navegador.set(COOKIE_CONTA, p.acesso);
    await db().update(t.sessoes).set(campos).where(eq(t.sessoes.id, p.id));
    expect(await semEfeito(p, () => pedir(arquivo, p.ids))).toBe('redirect /casa');
  });
});

it('hosted, the configuration does not exist', async () => {
  expect(await fim(pedir(SO_LOCAL[0], { pagina: '', vaga: '', experiencia: '', historia: '' }))).toBe('404');
});
