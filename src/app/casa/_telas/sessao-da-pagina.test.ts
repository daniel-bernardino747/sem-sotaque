// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { eq } from 'drizzle-orm';
import type { ReactElement, ReactNode } from 'react';
import { afterAll, afterEach, beforeEach, describe, expect, inject, it, vi } from 'vitest';

import { assinarConta } from '@/assinatura/falso';
import { contaLocal, criarVaga, entrar, gravarCabecalho, registrarMensagem, responderConsentimentoVagas, sessaoDaConta } from '@/db';
import { db, fecharDb } from '@/db/client';
import * as t from '@/db/schema';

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

const { COOKIE_CONTA } = await import('@/conta/acesso');
const acoes = await import('../acoes');
const { default: Casa } = await import('../page');
const { default: Conversa } = await import('../conversa/page');
const { default: Curriculo } = await import('../curriculo/page');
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
 * hook is a browser's: it stays closed, with the props the server gave it.
 */
async function elementos(no: ReactNode | Promise<ReactNode>): Promise<Elemento[]> {
  const pronto = await no;
  if (Array.isArray(pronto)) return (await Promise.all(pronto.map(elementos))).flat();
  if (typeof pronto !== 'object' || pronto === null || !('props' in pronto)) return [];
  const el = pronto as Elemento;
  if (typeof el.type !== 'function') return [el, ...(await elementos(el.props.children as ReactNode))];
  let dentro: ReactNode;
  try {
    dentro = await (el.type as (props: object) => ReactNode)(el.props);
  } catch (erro) {
    if (!/reading 'use[A-Z]/.test(String(erro))) throw erro;
    return [el];
  }
  return [el, ...(await elementos(dentro))];
}

/** What the browser adds after what the server bound: here, something to find. */
const DO_NAVEGADOR = { doNavegador: true };

/**
 * Each action the page gives the browser, as the server would receive it. An
 * action takes the session of its page first, and a Vaga's takes the Vaga next.
 */
async function ligadas(pagina: ReactNode | Promise<ReactNode>) {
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

const DE_QUALQUER_PAGINA = ['sairDaConta', 'salvarConfiguracao'];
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
async function confere(pagina: ReactNode | Promise<ReactNode>, p: { sessaoId: string; vagaId?: string }, esperadas: string[]) {
  const { acoes: dadas, telas } = await ligadas(pagina);
  for (const [nome, args] of dadas) {
    vistas.add(nome);
    const antes = DE_QUALQUER_PAGINA.includes(nome) ? [] : DA_VAGA.includes(nome) ? [p.sessaoId, p.vagaId] : [p.sessaoId];
    expect(args, nome).toEqual([...antes, DO_NAVEGADOR]);
  }
  expect(dadas.map(([nome]) => nome)).toEqual(expect.arrayContaining(['abriuOLink', 'apagarDados', ...esperadas]));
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
  return { contaId: r.conta.id, sessaoId, vagaId: await comDados(sessaoId) };
}

async function comDados(sessaoId: string) {
  await mudar(sessaoId, { estado: 'pronto', textoConsentimentoVersao: 'v4', consentiuEm: new Date(), vagasLiberadasEm: new Date() });
  await responderConsentimentoVagas(sessaoId, true);
  await db().insert(t.accomplishments).values({ sessaoId, tipo: 'engineering', enunciado: 'Fiz o painel de pedidos' });
  await registrarMensagem(sessaoId, { papel: 'assistente', conteudo: 'Quantos pedidos por dia?' });
  await cabecalho(sessaoId);
  const json = { sections: [] };
  const [selection] = await db().insert(t.selections).values({ sessaoId, json, violacoes: {}, aprovada: true }).returning();
  await db().insert(t.renders).values({ selectionId: selection.id, pdf: Buffer.from('%PDF-1.7'), medida: { pages: 1 } });
  await db().insert(t.geracoes).values({ sessaoId, versao: 1, selectionId: selection.id, iniciadaEm: new Date(0), terminadaEm: new Date() });
  const criacao = await criarVaga(sessaoId, { texto: 'Acme is hiring a Backend Engineer.', empresa: 'Acme', cargo: null, link: null });
  if (criacao.tipo !== 'criada') throw new Error(criacao.tipo);
  const vagaId = criacao.vaga.id;
  await db().insert(t.requisitos).values({ sessaoId, vagaId, texto: 'Kafka', tipo: 'obrigatorio', lacuna: true, resposta: 'ja_usei' });
  await db().update(t.vagas).set({ estagio: 'confirmada' }).where(eq(t.vagas.id, vagaId));
  return vagaId;
}

const mudar = (id: string, dados: Partial<typeof t.sessoes.$inferInsert>) => db().update(t.sessoes).set(dados).where(eq(t.sessoes.id, id));
const cabecalho = (id: string) =>
  gravarCabecalho(id, { nome: 'Inventada', email: 'i@example.com', linkedin: 'linkedin.com/in/i', github: null, local: 'Recife, Brazil' });
const casa = () => Casa({ searchParams: Promise.resolve({}) });
const params = (id: string) => ({ params: Promise.resolve({ id }), searchParams: Promise.resolve({}) });

describe.skipIf(semBanco)('each screen gives its actions the session it was made for', () => {
  it('the home, before and after the subscription and the consents', async () => {
    const sem = await pessoa({ assinar: false });
    await confere(casa(), sem, ['assinar', 'sairDaConta']);

    const p = await pessoa();
    await confere(casa(), p, ['continuarConversa', 'contarAlgo', 'gerarDeNovo', 'mudarLeitura', 'gerirAssinatura']);
    await mudar(p.sessaoId, { estado: 'novo', textoConsentimentoVersao: null });
    await confere(casa(), p, ['aceitarConsentimento']);
    await mudar(p.sessaoId, { estado: 'pronto', textoConsentimentoVersao: 'rodada-v1' });
    await confere(casa(), p, ['aceitarTudo']);
    await mudar(p.sessaoId, { estado: 'interrogando', textoConsentimentoVersao: 'v1' });
    await confere(casa(), p, ['reaceitarConsentimento']);

    await db().update(t.assinaturas).set({ status: 'past_due' }).where(eq(t.assinaturas.contaId, p.contaId));
    const { acoes: dadas } = await ligadas(casa());
    // The screen's and the frame's.
    expect(dadas.filter(([nome]) => nome === 'gerirAssinatura')).toEqual([
      ['gerirAssinatura', [p.sessaoId, DO_NAVEGADOR]],
      ['gerirAssinatura', [p.sessaoId, DO_NAVEGADOR]],
    ]);
  });

  it('the import, the conversation and the résumé', async () => {
    const p = await pessoa();
    await mudar(p.sessaoId, { estado: 'consentiu' });
    await confere(Conversa(), p, ['enviarCurriculo', 'enviarArquivoDoCorpus']);
    await mudar(p.sessaoId, { estado: 'importou' });
    await confere(Conversa(), p, ['comecarPerguntas']);
    await mudar(p.sessaoId, { estado: 'interrogando' });
    expect(await confere(Conversa(), p, ['terminar'])).toBe(1);

    await mudar(p.sessaoId, { estado: 'pronto' });
    expect(await confere(Curriculo(), p, ['enviarCabecalho', 'gerarDeNovo', 'enviarIndicacoes', 'enviarOpiniao'])).toBe(1);
    await db().update(t.geracoes).set({ erro: 'render' }).where(eq(t.geracoes.sessaoId, p.sessaoId));
    await confere(Curriculo(), p, ['tentarDeNovo']);
    await db().delete(t.geracoes).where(eq(t.geracoes.sessaoId, p.sessaoId));
    await confere(Curriculo(), p, ['enviarCabecalho']);
    await confere(Exportar(), p, []);
  });

  it('the Vagas', async () => {
    const p = await pessoa();
    await confere(VagaNova(), p, ['colarVaga']);
    await mudar(p.sessaoId, { vagasConsentiuEm: null });
    await confere(VagaNova(), p, ['responderVagas']);

    const vaga = () => Vaga(params(p.vagaId));
    await confere(vaga(), p, ['conversarSobreAVaga', 'gerarParaAVaga', 'confirmarVaga', 'apagarVaga']);
    await db().insert(t.geracoes).values({ sessaoId: p.sessaoId, vagaId: p.vagaId, versao: 1, erro: 'render', terminadaEm: new Date() });
    await confere(vaga(), p, ['tentarDeNovoNaVaga']);
    await db().delete(t.cabecalhos).where(eq(t.cabecalhos.sessaoId, p.sessaoId));
    await confere(vaga(), p, ['enviarCabecalhoDaVaga']);

    const { abrirConversaDaVaga } = await import('@/avaliador');
    await abrirConversaDaVaga(p.sessaoId, p.vagaId);
    expect(await confere(ConversaDaVaga(params(p.vagaId)), p, ['terminar'])).toBe(1);
    await db().update(t.vagas).set({ estagio: 'leitura_falhou' }).where(eq(t.vagas.id, p.vagaId));
    await confere(vaga(), p, ['lerDeNovo', 'apagarVaga']);
  });

  it('every action was on one of them (the configuration is only in MODO=local)', () => {
    expect([...vistas, 'salvarConfiguracao'].sort()).toEqual(Object.keys(acoes).sort());
  });
});

describe.skipIf(semBanco)('in MODO=local', () => {
  it('the screens give the local session, whatever the cookie', async () => {
    const outra = await pessoa();
    vi.stubEnv('MODO', 'local');
    const sessaoId = (await sessaoDaConta((await contaLocal()).id))!.id;
    expect(sessaoId).not.toBe(outra.sessaoId);
    const antes = (await sessaoDaConta((await contaLocal()).id))!.estado;
    try {
      await mudar(sessaoId, { estado: 'interrogando' });
      await confere(casa(), { sessaoId }, ['continuarConversa']);
      expect(await confere(Conversa(), { sessaoId }, ['terminar'])).toBe(1);
      const { default: Configuracao } = await import('../configuracao/page');
      await confere(Configuracao(), { sessaoId }, ['salvarConfiguracao']);
    } finally {
      await mudar(sessaoId, { estado: antes });
    }
  });
});

describe.skipIf(semBanco)('a page drawn again in place for another session', () => {
  it('starts over', async () => {
    const chave = async () => {
      const { Moldura } = await import('./moldura');
      return ((await Moldura({ children: null })) as Elemento).key;
    };
    const a = await pessoa();
    expect(await chave()).toBe(a.sessaoId);
    expect(await chave()).toBe(a.sessaoId);
    const b = await pessoa();
    expect(await chave()).toBe(b.sessaoId);
  });
});
