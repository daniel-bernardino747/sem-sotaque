// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { readdirSync } from 'node:fs';
import path from 'node:path';

import { eq } from 'drizzle-orm';
import type { ReactElement, ReactNode } from 'react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, inject, it, vi } from 'vitest';

import { assinarConta } from '@/assinatura/falso';
import { contaLocal, criarVaga, entrar, gravarCabecalho, registrarMensagem, responderConsentimentoVagas, sessaoDaConta } from '@/db';
import { db, fecharDb } from '@/db/client';
import * as t from '@/db/schema';
import sample from '@/render/__fixtures__/sample-selection.json';
import { selectionSchema } from '@/render/resume';

/** The browser's cookies, as `next/headers` would read them in a request. */
const navegador = new Map<string, string>();
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (nome: string) => (navegador.has(nome) ? { name: nome, value: navegador.get(nome) } : undefined),
  }),
}));
vi.mock('next/server', async (original) => ({ ...(await original<object>()), connection: async () => {} }));
vi.mock('@/geracao/segundo-plano', () => ({ garantirGeracao: vi.fn(), novaGeracao: vi.fn() }));
vi.mock('@/vaga', () => ({ garantirLeitura: vi.fn() }));

// No action runs: each one only says what it was called with.
const chamadas = vi.hoisted((): [string, unknown[]][] => []);
vi.mock('../acoes', async (original) => {
  const nomes = Object.entries(await original<object>()).filter(([, valor]) => typeof valor === 'function');
  return Object.fromEntries(nomes.map(([nome]) => [nome, (...args: unknown[]) => void chamadas.push([nome, args])]));
});

vi.mock('@/lingua/acoes', () => ({ escolherLingua: (...args: unknown[]) => void chamadas.push(['escolherLingua', args]) }));

const { COOKIE_CONTA } = await import('@/conta/acesso');
const { COOKIE_LINGUA } = await import('@/lingua/servidor');
const acoes = await import('../acoes');
const { default: Casa } = await import('../page');
const { default: Conversa } = await import('../conversa/page');
const { default: Curriculo } = await import('../curriculo/page');
const { default: Experiencia } = await import('../curriculo/[experiencia]/page');
const { default: Historia } = await import('../curriculo/[experiencia]/[historia]/page');
const { default: Conta } = await import('../conta/page');
const { default: Vagas } = await import('../vagas/page');
const { default: Configuracao } = await import('../configuracao/page');
const { default: Exportar } = await import('../exportar/page');
const { default: VagaNova } = await import('../vagas/nova/page');
const { default: Vaga } = await import('../vagas/[id]/page');
const { default: ConversaDaVaga } = await import('../vagas/[id]/conversa/page');
const { Chat } = await import('./chat');
const { SaidaDaSecao } = await import('./fim');

const semBanco = !inject('bancoDisponivel');
afterAll(fecharDb);
beforeEach(() => {
  navegador.clear();
  chamadas.length = 0;
  vi.stubEnv('MODO', 'hospedado');
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => vi.unstubAllEnvs());

type Elemento = ReactElement<Record<string, unknown>>;

/**
 * Every element of a page, with its server components opened. One that uses a
 * hook is a browser's: it stays closed, but not what is in its props.
 */
async function elementos(no: unknown): Promise<Elemento[]> {
  const pronto = await no;
  if (Array.isArray(pronto)) return (await Promise.all(pronto.map(elementos))).flat();
  if (typeof pronto !== 'object' || pronto === null) return [];
  if (!('props' in pronto)) {
    return Object.getPrototypeOf(pronto) === Object.prototype ? elementos(Object.values(pronto)) : [];
  }
  const el = pronto as Elemento;
  if (typeof el.type !== 'function') return [el, ...(await elementos(el.props.children as ReactNode))];
  let dentro: ReactNode;
  try {
    dentro = await (el.type as (props: object) => ReactNode)(el.props);
  } catch (erro) {
    if (!/reading 'use[A-Z]|Invalid hook call/.test(String(erro))) throw erro;
    return [el, ...(await elementos(Object.values(el.props)))];
  }
  return [el, ...(await elementos(dentro))];
}

/** What the browser adds after what the server bound: here, something to find. */
const DO_NAVEGADOR = { doNavegador: true };

/**
 * Each action the page gives the browser, as the server would receive it. An
 * action takes the session of its page first, and a Vaga's takes the Vaga next.
 */
async function ligadas(pagina: unknown) {
  const todos = await elementos(pagina);
  chamadas.length = 0;
  for (const el of todos) {
    for (const [nome, valor] of Object.entries(el.props)) {
      if (typeof valor !== 'function') continue;
      const antes = chamadas.length;
      (valor as (arg: unknown) => void)(DO_NAVEGADOR);
      expect(chamadas.length, `${nome} is an action`).toBe(antes + 1);
    }
  }
  const telas = todos.filter((el) => el.type === Chat || el.type === SaidaDaSecao).map((el) => el.props.daPagina);
  return { acoes: [...chamadas], telas };
}

/** `escolherLingua` only sets this browser's cookie. */
const DE_QUALQUER_PAGINA = ['sairDaConta', 'salvarConfiguracao', 'escolherLingua'];
const DA_VAGA = [
  'lerDeNovo',
  'confirmarVaga',
  'apagarVaga',
  'gerarParaAVaga',
  'enviarCabecalhoDaVaga',
  'tentarDeNovoNaVaga',
  'conversarSobreAVaga',
];

const vistas = new Set<string>();

/** The page gives these actions and no others besides the frame's, each for this session. Returns how many screens send on their own. */
async function confere(pagina: unknown, p: { sessaoId: string; vagaId?: string }, esperadas: string[]) {
  const { acoes: dadas, telas } = await ligadas(pagina);
  for (const [nome, args] of dadas) {
    vistas.add(nome);
    const antes = DE_QUALQUER_PAGINA.includes(nome) ? [] : DA_VAGA.includes(nome) ? [p.sessaoId, p.vagaId] : [p.sessaoId];
    expect(args, nome).toEqual([...antes, DO_NAVEGADOR]);
  }
  expect(dadas.map(([nome]) => nome)).toEqual(expect.arrayContaining(['apagarDados', ...esperadas]));
  for (const daPagina of telas) expect(daPagina).toBe(p.sessaoId);
  return telas.length;
}

/** An invented subscriber with a Corpus, a delivered résumé and a confirmed Vaga, signed in. */
async function pessoa({ assinar = true } = {}) {
  const r = await entrar({ provedor: 'github', idNoProvedor: `telas-${crypto.randomUUID()}`, email: null, nome: 'Inventada' });
  if (r.tipo !== 'entrou') throw new Error(r.tipo);
  if (assinar) await assinarConta(r.conta.id);
  navegador.set(COOKIE_CONTA, r.acesso);
  const sessaoId = (await sessaoDaConta(r.conta.id))!.id;
  return { contaId: r.conta.id, sessaoId, ...(await comDados(sessaoId)) };
}

async function comDados(sessaoId: string) {
  await mudar(sessaoId, { estado: 'pronto', textoConsentimentoVersao: 'v4', consentiuEm: new Date(), vagasLiberadasEm: new Date() });
  await responderConsentimentoVagas(sessaoId, true);
  const [{ id: experiencia }] = await db()
    .insert(t.affiliations)
    .values({ sessaoId, organizacao: 'Padaria Inventada', cargo: 'Dev', periodoConfirmado: true, descricaoPublica: 'uma padaria' })
    .returning();
  const [{ id: historia }] = await db()
    .insert(t.accomplishments)
    .values({ sessaoId, affiliationId: experiencia, tipo: 'engineering', enunciado: 'Fiz o painel de pedidos' })
    .returning();
  await registrarMensagem(sessaoId, { papel: 'assistente', conteudo: 'Quantos pedidos por dia?' });
  await cabecalho(sessaoId);
  const json = selectionSchema.parse(sample);
  const [selection] = await db().insert(t.selections).values({ sessaoId, json, violacoes: {}, aprovada: true }).returning();
  await db().insert(t.renders).values({ selectionId: selection.id, pdf: Buffer.from('%PDF-1.7'), medida: { pages: 1 } });
  await db().insert(t.geracoes).values({ sessaoId, versao: 1, selectionId: selection.id, iniciadaEm: new Date(0), terminadaEm: new Date() });
  const criacao = await criarVaga(sessaoId, { texto: 'Acme is hiring a Backend Engineer.', empresa: 'Acme', cargo: null, link: null });
  if (criacao.tipo !== 'criada') throw new Error(criacao.tipo);
  const vagaId = criacao.vaga.id;
  await db().insert(t.requisitos).values({ sessaoId, vagaId, texto: 'Kafka', tipo: 'obrigatorio', lacuna: true, resposta: 'ja_usei' });
  await db().update(t.vagas).set({ estagio: 'confirmada' }).where(eq(t.vagas.id, vagaId));
  return { vagaId, experiencia, historia };
}

const mudar = (id: string, dados: Partial<typeof t.sessoes.$inferInsert>) => db().update(t.sessoes).set(dados).where(eq(t.sessoes.id, id));
const cabecalho = (id: string) =>
  gravarCabecalho(id, { nome: 'Inventada', email: 'i@example.com', linkedin: 'linkedin.com/in/i', github: null, local: 'Recife, Brazil' });
const casa = () => Casa({ searchParams: Promise.resolve({}) });
const params = (id: string) => ({ params: Promise.resolve({ id }), searchParams: Promise.resolve({}) });

/** Opens the app in this language, whatever the texts it has in it. */
function emLingua(lingua: 'pt' | 'en') {
  if (lingua === 'pt') return;
  vi.stubEnv('INGLES', 'ligado');
  navegador.set(COOKIE_LINGUA, 'en');
}

describe.skipIf(semBanco).each(['pt', 'en'] as const)('in %s, each screen gives its actions the session it was made for', (lingua) => {
  beforeEach(() => emLingua(lingua));
  beforeAll(() => vistas.clear());

  it('the home, before and after the subscription and the consents', async () => {
    const sem = await pessoa({ assinar: false });
    await confere(casa(), sem, ['abriuOLink', 'assinar', 'sairDaConta']);

    const p = await pessoa();
    await confere(casa(), p, ['contarAlgo']);
    await mudar(p.sessaoId, { estado: 'novo', textoConsentimentoVersao: null });
    await confere(casa(), p, ['abriuOLink', 'aceitarConsentimento']);
    await mudar(p.sessaoId, { estado: 'pronto', textoConsentimentoVersao: 'rodada-v1' });
    await confere(casa(), p, ['abriuOLink', 'aceitarTudo']);
    await mudar(p.sessaoId, { estado: 'interrogando', textoConsentimentoVersao: 'v1' });
    await confere(casa(), p, ['abriuOLink', 'reaceitarConsentimento']);

    await db().update(t.assinaturas).set({ status: 'past_due' }).where(eq(t.assinaturas.contaId, p.contaId));
    await confere(casa(), p, ['abriuOLink', 'gerirAssinatura']);
  });

  it('the Conta and the page of the Corpus, with and without a subscription', async () => {
    const trocar = lingua === 'en' ? ['escolherLingua'] : [];
    const p = await pessoa();
    await confere(Conta(), p, ['mudarLeitura', 'gerirAssinatura', 'sairDaConta', ...trocar]);
    // Its own "Apagar meus dados", and the one at the foot.
    const { acoes: dadas } = await ligadas(Conta());
    expect(dadas.filter(([nome]) => nome === 'apagarDados')).toEqual(Array(2).fill(['apagarDados', [p.sessaoId, DO_NAVEGADOR]]));
    await confere(Exportar(), p, []);
    const sem = await pessoa({ assinar: false });
    await confere(Conta(), sem, ['abriuOLink', 'mudarLeitura', 'sairDaConta', ...trocar]);
  });

  it('the import, and the conversation open and ended', async () => {
    const p = await pessoa();
    await mudar(p.sessaoId, { estado: 'consentiu' });
    await confere(Conversa(), p, ['enviarCurriculo', 'enviarArquivoDoCorpus']);
    await mudar(p.sessaoId, { estado: 'importou' });
    await confere(Conversa(), p, ['comecarPerguntas']);
    await mudar(p.sessaoId, { estado: 'interrogando' });
    expect(await confere(Conversa(), p, ['terminar'])).toBe(1);
    await mudar(p.sessaoId, { estado: 'gerando' });
    expect(await confere(Conversa(), p, [])).toBe(0);
    await mudar(p.sessaoId, { estado: 'pronto' });
    expect(await confere(Conversa(), p, ['continuarConversa', 'contarAlgo'])).toBe(0);
  });

  it('the résumé and its map', async () => {
    const p = await pessoa();
    expect(await confere(Curriculo(), p, ['enviarCabecalho', 'gerarDeNovo', 'enviarIndicacoes', 'enviarOpiniao'])).toBe(1);
    await confere(Experiencia({ params: Promise.resolve(p) }), p, []);
    await confere(Historia({ params: Promise.resolve(p) }), p, []);
    await db().update(t.geracoes).set({ erro: 'render' }).where(eq(t.geracoes.sessaoId, p.sessaoId));
    await confere(Curriculo(), p, ['tentarDeNovo']);
    await db().delete(t.geracoes).where(eq(t.geracoes.sessaoId, p.sessaoId));
    await confere(Curriculo(), p, ['enviarCabecalho']);
    await mudar(p.sessaoId, { estado: 'interrogando' });
    await confere(Curriculo(), p, []);
  });

  it('the Vagas, at every stage', async () => {
    const p = await pessoa();
    await confere(Vagas(), p, []);
    await confere(VagaNova(), p, ['colarVaga']);
    await mudar(p.sessaoId, { vagasConsentiuEm: null });
    await confere(VagaNova(), p, ['responderVagas']);

    const vaga = () => Vaga(params(p.vagaId));
    await confere(vaga(), p, ['conversarSobreAVaga', 'gerarParaAVaga', 'confirmarVaga', 'apagarVaga']);
    const [geracao] = await db().insert(t.geracoes).values({ sessaoId: p.sessaoId, vagaId: p.vagaId, versao: 1, iniciadaEm: new Date() }).returning();
    await confere(vaga(), p, []);
    await db().update(t.geracoes).set({ erro: 'render', terminadaEm: new Date() }).where(eq(t.geracoes.id, geracao.id));
    await confere(vaga(), p, ['tentarDeNovoNaVaga', 'confirmarVaga', 'apagarVaga']);
    await db().delete(t.cabecalhos).where(eq(t.cabecalhos.sessaoId, p.sessaoId));
    await confere(vaga(), p, ['enviarCabecalhoDaVaga', 'conversarSobreAVaga', 'apagarVaga']);

    const { abrirConversaDaVaga } = await import('@/avaliador');
    await abrirConversaDaVaga(p.sessaoId, p.vagaId);
    await registrarMensagem(p.sessaoId, { papel: 'assistente', conteudo: 'Onde você usou Kafka?', vagaId: p.vagaId });
    expect(await confere(ConversaDaVaga(params(p.vagaId)), p, ['terminar'])).toBe(1);

    const noEstagio = (estagio: 'lendo' | 'leitura_falhou' | 'lida') => db().update(t.vagas).set({ estagio }).where(eq(t.vagas.id, p.vagaId));
    await noEstagio('lida');
    await confere(vaga(), p, ['confirmarVaga', 'apagarVaga']);
    await noEstagio('leitura_falhou');
    await confere(vaga(), p, ['lerDeNovo', 'apagarVaga']);
    await noEstagio('lendo');
    await confere(vaga(), p, ['apagarVaga']);
  });

  it('every action was on one of them (the configuration is only in MODO=local)', () => {
    vistas.delete('escolherLingua');
    expect([...vistas, 'salvarConfiguracao'].sort()).toEqual(Object.keys(acoes).sort());
  });
});

describe('every page of /casa', () => {
  it('is one of the above, or the configuration, below', () => {
    const casa = path.join(process.cwd(), 'src/app/casa');
    const paginas = readdirSync(casa, { recursive: true, encoding: 'utf8' })
      .filter((f) => path.basename(f) === 'page.tsx')
      .map((f) => f.replaceAll('\\', '/'));
    expect(paginas.sort()).toEqual(
      [
        'page.tsx',
        'configuracao/page.tsx',
        'conta/page.tsx',
        'conversa/page.tsx',
        'curriculo/page.tsx',
        'curriculo/[experiencia]/page.tsx',
        'curriculo/[experiencia]/[historia]/page.tsx',
        'exportar/page.tsx',
        'vagas/page.tsx',
        'vagas/nova/page.tsx',
        'vagas/[id]/page.tsx',
        'vagas/[id]/conversa/page.tsx',
      ].sort(),
    );
  });
});

describe.skipIf(semBanco).each(['pt', 'en'] as const)('in MODO=local, in %s', (lingua) => {
  it('the screens give the local session, whatever the cookie', async () => {
    const outra = await pessoa();
    emLingua(lingua);
    vi.stubEnv('MODO', 'local');
    const { id: sessaoId, estado } = (await sessaoDaConta((await contaLocal()).id))!;
    expect(sessaoId).not.toBe(outra.sessaoId);
    try {
      await mudar(sessaoId, { estado: 'interrogando' });
      await confere(casa(), { sessaoId }, ['contarAlgo']);
      expect(await confere(Conversa(), { sessaoId }, ['terminar'])).toBe(1);
      await confere(Conta(), { sessaoId }, []);
      await confere(Configuracao(), { sessaoId }, ['salvarConfiguracao']);
    } finally {
      await mudar(sessaoId, { estado });
    }
  });
});
