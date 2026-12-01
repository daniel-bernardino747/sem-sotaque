// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { eq, getTableColumns, inArray, is } from 'drizzle-orm';
import { PgTable, type PgColumn } from 'drizzle-orm/pg-core';
import { afterAll, beforeEach, describe, expect, inject, it, vi } from 'vitest';

import { arquivoInventado } from '@/arquivo-do-corpus/inventado';
import { abrirConversaDaVaga, planoVazio } from '@/avaliador';
import { assinarConta, cobrancaFalsa, type CobrancaFalsa } from '@/assinatura/falso';
import { usarCobranca } from '@/assinatura/stripe';
import { CONSENTIMENTO_VERSAO, REACEITE_VERSAO } from '@/conteudo/consentimento';
import {
  criarVaga,
  entrar,
  gravarCabecalho,
  gravarPlano,
  registrarMensagem,
  responderConsentimentoVagas,
  sessaoDaConta,
} from '@/db';
import { db, fecharDb } from '@/db/client';
import * as t from '@/db/schema';
import { emSerie, ocupada } from '@/interrogatorio/trava';

/** The browser's cookies, as `next/headers` would read them in a request. */
const navegador = new Map<string, string>();
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (nome: string) => (navegador.has(nome) ? { name: nome, value: navegador.get(nome) } : undefined),
    delete: ({ name }: { name: string }) => navegador.delete(name),
  }),
}));
// `connection()` marks a page as per request; outside a request it throws.
vi.mock('next/server', async (original) => ({ ...(await original<object>()), connection: async () => {} }));

// What works in the background or calls the model. The turn is the real one, on a model that never answers.
const comecou = vi.hoisted(() => ({
  garantirGeracao: vi.fn(),
  novaGeracao: vi.fn(async () => true),
  garantirLeitura: vi.fn(),
  importarCurriculo: vi.fn(),
  modelo: vi.fn(async () => Promise.reject(new Error('no model in this test'))),
  turno: vi.fn(),
}));
vi.mock('@/geracao/segundo-plano', () => ({ garantirGeracao: comecou.garantirGeracao, novaGeracao: comecou.novaGeracao }));
vi.mock('@/vaga', () => ({ garantirLeitura: comecou.garantirLeitura }));
vi.mock('@/import', async (original) => ({ ...(await original<object>()), importarCurriculo: comecou.importarCurriculo }));
vi.mock('@/llm/cliente', async (original) => ({
  ...(await original<object>()),
  llm: () => new Proxy({}, { get: () => comecou.modelo }),
}));
vi.mock('@/interrogatorio/turno', async (original) => {
  const real = await original<typeof import('@/interrogatorio/turno')>();
  comecou.turno.mockImplementation(real.turno as never);
  return { ...real, turno: comecou.turno };
});

const { COOKIE_CONTA } = await import('./acesso');
const { COOKIE_LINGUA } = await import('@/lingua/servidor');
const { textoParaMostrar } = await import('@/sessao/texto-mostrado');
const { POST: chat } = await import('@/app/casa/chat/route');
const { POST: chatDaVaga } = await import('@/app/casa/vagas/[id]/chat/route');
const { POST: fim } = await import('@/app/casa/fim/route');
const acoes = await import('@/app/casa/acoes');

const semBanco = !inject('bancoDisponivel');
afterAll(fecharDb);
let stripe: CobrancaFalsa;
beforeEach(() => {
  navegador.clear();
  vi.clearAllMocks();
  vi.unstubAllEnvs();
  vi.spyOn(console, 'error').mockImplementation(() => {});
  stripe = cobrancaFalsa();
  usarCobranca(stripe);
});
afterAll(() => usarCobranca(null));

/** Where `redirect()` goes, or null when the action answers on its own. */
async function destino(promessa: Promise<unknown>): Promise<string | null> {
  const erro = await promessa.then(
    () => null,
    (e: unknown) => e,
  );
  if (!erro) return null;
  const digest = (erro as { digest?: string }).digest;
  if (!digest?.startsWith('NEXT_REDIRECT')) throw erro;
  return digest.split(';')[2];
}

function form(campos: Record<string, string | File> = {}): FormData {
  const f = new FormData();
  for (const [nome, valor] of Object.entries(campos)) f.set(nome, valor);
  return f;
}

type Mudancas = Partial<typeof t.sessoes.$inferInsert>;

/** How a person is, for an action to have something to act on. */
interface Situacao {
  sessao?: Mudancas;
  vaga?: Partial<typeof t.vagas.$inferInsert>;
  semCorpus?: boolean;
  semAssinatura?: boolean;
}

/** An invented person with data of every kind, subscribed unless it says otherwise. */
async function pessoa({ sessao = {}, vaga = {}, semCorpus, semAssinatura }: Situacao = {}) {
  const r = await entrar({ provedor: 'github', idNoProvedor: `pagina-${crypto.randomUUID()}`, email: null, nome: 'Inventada' });
  if (r.tipo !== 'entrou') throw new Error(r.tipo);
  const assinatura = semAssinatura ? null : await assinarConta(r.conta.id);
  // What Stripe says of it, for the fake the actions use.
  for (const [id, dados] of assinatura?.stripe.assinaturas ?? []) stripe.assinaturas.set(id, dados);
  const { id } = (await sessaoDaConta(r.conta.id))!;
  const emDia = { estado: 'pronto', textoConsentimentoVersao: 'v4', consentiuEm: new Date() } as const;
  await db().update(t.sessoes).set({ ...emDia, vagasLiberadasEm: new Date() }).where(eq(t.sessoes.id, id));
  await responderConsentimentoVagas(id, true);
  if (!semCorpus) {
    const [aff] = await db().insert(t.affiliations).values({ sessaoId: id, organizacao: 'Padaria Inventada', cargo: 'Dev' }).returning();
    const [acc] = await db()
      .insert(t.accomplishments)
      .values({ sessaoId: id, affiliationId: aff.id, tipo: 'engineering', enunciado: 'Fiz o painel de pedidos' })
      .returning();
    await db().insert(t.metrics).values({ accomplishmentId: acc.id, texto: '10 pedidos', valores: [10], origem: 'afirmado' });
    await db().insert(t.accomplishments).values({ sessaoId: id, affiliationId: aff.id, tipo: 'engineering', enunciado: 'Integrei o frete' });
    await gravarCabecalho(id, { nome: 'Inventada', email: 'antes@example.com', linkedin: 'linkedin.com/in/antes', github: null, local: 'Recife, Brazil' });
    const [selection] = await db().insert(t.selections).values({ sessaoId: id, json: { x: 1 }, aprovada: true }).returning();
    await db().insert(t.renders).values({ selectionId: selection.id, pdf: Buffer.from('%PDF-1.7'), medida: { pages: 1 } });
    await db().insert(t.geracoes).values({ sessaoId: id, versao: 1, selectionId: selection.id, terminadaEm: new Date() });
  }
  await registrarMensagem(id, { papel: 'assistente', conteudo: 'Quantos pedidos por dia?' });
  await db().insert(t.erros).values({ sessaoId: id, origem: 'servidor', onde: 'teste', classe: 'Error' });
  const criacao = await criarVaga(id, { texto: 'Acme is hiring a Backend Engineer.', empresa: null, cargo: null, link: null });
  if (criacao.tipo !== 'criada') throw new Error(criacao.tipo);
  const vagaId = criacao.vaga.id;
  await db().insert(t.requisitos).values({ sessaoId: id, vagaId, texto: 'Kafka', tipo: 'obrigatorio', lacuna: true, resposta: 'ja_usei' });
  await db().update(t.vagas).set({ estagio: 'confirmada', ...vaga }).where(eq(t.vagas.id, vagaId));
  if (Object.keys(sessao).length > 0) await db().update(t.sessoes).set(sessao).where(eq(t.sessoes.id, id));
  return { contaId: r.conta.id, acesso: r.acesso, sessaoId: id, vagaId };
}
type Pessoa = Awaited<ReturnType<typeof pessoa>>;

/** Two people as `situacao` says, with the second one signed in on this browser. */
async function duas(situacao: Situacao = {}): Promise<{ a: Pessoa; b: Pessoa }> {
  const a = await pessoa(situacao);
  const b = await pessoa(situacao);
  navegador.set(COOKIE_CONTA, b.acesso);
  return { a, b };
}

const emOrdem = (linhas: object[]) => linhas.map((l) => JSON.stringify(l)).sort();

/** Everything a person has: the account, its sign-ins and subscription, and each table with rows of the session. */
async function retrato({ contaId, sessaoId }: Pessoa) {
  const tudo: Record<string, string[]> = {};
  const guardar = async (nome: string, tabela: PgTable, coluna: PgColumn, valores: string[]) => {
    tudo[nome] = valores.length ? emOrdem(await db().select().from(tabela).where(inArray(coluna, valores))) : [];
  };
  await guardar('contas', t.contas, t.contas.id, [contaId]);
  await guardar('sessoes', t.sessoes, t.sessoes.id, [sessaoId]);
  for (const [nome, tabela] of Object.entries(t)) {
    if (!is(tabela, PgTable)) continue;
    const colunas: Record<string, PgColumn> = getTableColumns(tabela);
    if (colunas.sessaoId) await guardar(nome, tabela, colunas.sessaoId, [sessaoId]);
    else if (colunas.contaId) await guardar(nome, tabela, colunas.contaId, [contaId]);
  }
  const ids = (nome: string) => tudo[nome].map((l) => (JSON.parse(l) as { id: string }).id);
  await guardar('metrics', t.metrics, t.metrics.accomplishmentId, ids('accomplishments'));
  await guardar('renders', t.renders, t.renders.selectionId, ids('selections'));
  return tudo;
}

/** What was started, and what Stripe was asked for. */
const feito = () => ({
  comecou: Object.entries(comecou).flatMap(([nome, f]) => (f.mock.calls.length ? [nome] : [])),
  stripe: [...stripe.lidas, ...stripe.canceladas, ...stripe.checkouts, ...stripe.portais, ...stripe.fechados],
});
const NADA = { comecou: [], stripe: [] };

const CABECALHO = {
  nome: 'Pessoa Inventada',
  email: 'depois@example.com',
  linkedin: 'linkedin.com/in/depois',
  local: 'Natal, Brazil',
};

/** The answer to a consent, with the seal of `texto` as this session's screen gave it. */
async function aceite(texto: string, { sessaoId }: Pessoa, campos: Record<string, string>) {
  return form({ ...campos, selo: (await textoParaMostrar(sessaoId, texto)).selo });
}

interface Acao extends Situacao {
  chamar: (pagina: string, p: Pessoa) => Promise<unknown>;
}

/** The actions that are only for the session their page was made for, each with something to act on. */
const DA_PAGINA: Record<string, Acao> = {
  aceitarConsentimento: {
    sessao: { estado: 'novo', textoConsentimentoVersao: null, consentiuEm: null },
    chamar: async (pagina, p) => acoes.aceitarConsentimento(pagina, await aceite(CONSENTIMENTO_VERSAO, p, { aceito: 'sim', pode_ler: 'sim' })),
  },
  aceitarTudo: {
    sessao: { textoConsentimentoVersao: 'rodada-v1' },
    chamar: async (pagina, p) => acoes.aceitarTudo(pagina, await aceite(CONSENTIMENTO_VERSAO, p, { aceito: 'sim' })),
  },
  reaceitarConsentimento: {
    sessao: { estado: 'interrogando', textoConsentimentoVersao: 'v1' },
    chamar: async (pagina, p) => acoes.reaceitarConsentimento(pagina, await aceite(REACEITE_VERSAO, p, { resposta: 'sim' })),
  },
  mudarLeitura: { chamar: (pagina) => acoes.mudarLeitura(pagina, form({ leitura: 'ligar' })) },
  apagarDados: { chamar: (pagina) => acoes.apagarDados(pagina, { erro: false }, form()) },
  assinar: { semAssinatura: true, chamar: (pagina) => acoes.assinar(pagina, { erro: false }, form()) },
  gerirAssinatura: { chamar: (pagina) => acoes.gerirAssinatura(pagina) },
  enviarCurriculo: {
    sessao: { estado: 'consentiu' },
    chamar: (pagina) => acoes.enviarCurriculo(pagina, { erro: null, texto: '' }, form({ texto: 'Um currículo inventado. '.repeat(40) })),
  },
  enviarArquivoDoCorpus: {
    sessao: { estado: 'consentiu' },
    semCorpus: true,
    chamar: (pagina) =>
      acoes.enviarArquivoDoCorpus(pagina, { erro: null, razao: null }, form({ corpus: new File([JSON.stringify(arquivoInventado())], 'corpus.json') })),
  },
  comecarPerguntas: { sessao: { estado: 'importou' }, chamar: (pagina) => acoes.comecarPerguntas(pagina) },
  terminar: { sessao: { estado: 'interrogando' }, chamar: (pagina) => acoes.terminar(pagina) },
  continuarConversa: { chamar: (pagina) => acoes.continuarConversa(pagina, form()) },
  contarAlgo: { chamar: (pagina) => acoes.contarAlgo(pagina, form()) },
  enviarCabecalho: { chamar: (pagina) => acoes.enviarCabecalho(pagina, { erro: null, valores: {} }, form(CABECALHO)) },
  gerarDeNovo: { chamar: (pagina) => acoes.gerarDeNovo(pagina) },
  tentarDeNovo: { chamar: (pagina) => acoes.tentarDeNovo(pagina) },
  enviarIndicacoes: {
    chamar: (pagina) =>
      acoes.enviarIndicacoes(pagina, { erro: null, enviados: 0, valores: {} }, form({ nome: 'Beto Inventado', contato: 'linkedin.com/in/beto' })),
  },
  enviarOpiniao: {
    chamar: (pagina) =>
      acoes.enviarOpiniao(pagina, { erro: null, enviados: 0, valores: {} }, form({ comentario: 'Uma opinião inventada.' })),
  },
  responderVagas: {
    sessao: { vagasConsentiuEm: null },
    chamar: (pagina) => acoes.responderVagas(pagina, form({ resposta: 'sim' })),
  },
  colarVaga: {
    chamar: (pagina) => acoes.colarVaga(pagina, { erro: null, valores: {} }, form({ texto: 'Acme is hiring. '.repeat(40) })),
  },
  lerDeNovo: { vaga: { estagio: 'leitura_falhou' }, chamar: (pagina, p) => acoes.lerDeNovo(pagina, p.vagaId) },
  confirmarVaga: {
    chamar: (pagina, p) => acoes.confirmarVaga(pagina, p.vagaId, { erro: null, valores: {} }, form({ empresa: 'Acme', cargo: 'Dev' })),
  },
  apagarVaga: { chamar: (pagina, p) => acoes.apagarVaga(pagina, p.vagaId) },
  gerarParaAVaga: { chamar: (pagina, p) => acoes.gerarParaAVaga(pagina, p.vagaId) },
  enviarCabecalhoDaVaga: {
    chamar: (pagina, p) => acoes.enviarCabecalhoDaVaga(pagina, p.vagaId, { erro: null, valores: {} }, form(CABECALHO)),
  },
  tentarDeNovoNaVaga: { chamar: (pagina, p) => acoes.tentarDeNovoNaVaga(pagina, p.vagaId) },
  conversarSobreAVaga: { chamar: (pagina, p) => acoes.conversarSobreAVaga(pagina, p.vagaId) },
  // Called as the page opens, not by the person: it answers nothing and sends nowhere.
  abriuOLink: { chamar: (pagina) => acoes.abriuOLink(pagina) },
};

/** The others, and why each does not need it. */
const DE_QUALQUER_PAGINA = {
  sairDaConta: 'signing out is always allowed: it ends this browser’s sign-in, whoever’s it is',
  salvarConfiguracao: 'only in MODO=local, which has one account; the configuration is the machine’s',
};

const semDestino = (nome: string) => (nome === 'abriuOLink' ? null : '/casa');

/** What is not the signed-in session's id, the other person's first. */
const OUTRAS = (a: Pessoa, b: Pessoa): Record<string, unknown> => ({
  'another session': a.sessaoId,
  'the account': b.contaId,
  'in another case': b.sessaoId.toUpperCase(),
  'in a list': [b.sessaoId],
  'in an object': { toString: () => b.sessaoId, id: b.sessaoId },
  empty: '',
  null: null,
  undefined: undefined,
  'a form': form({ daPagina: b.sessaoId }),
  'a previous state': { erro: null, valores: {}, enviados: 0 },
});

describe('every action is in one of the lists', () => {
  it('so a new one has to choose', () => {
    const exportadas = Object.keys(acoes).filter((nome) => typeof acoes[nome as keyof typeof acoes] === 'function');
    expect([...Object.keys(DA_PAGINA), ...Object.keys(DE_QUALQUER_PAGINA)].sort()).toEqual(exportadas.sort());
  });
});

describe.skipIf(semBanco).each(Object.keys(DA_PAGINA))('%s', (nome) => {
  const { chamar, ...situacao } = DA_PAGINA[nome];

  it('does nothing for a page of another session', async () => {
    const { a, b } = await duas(situacao);
    const antes = [await retrato(a), await retrato(b)];
    for (const [qual, pagina] of Object.entries(OUTRAS(a, b))) {
      const foi = await destino(chamar(pagina as string, b)).catch((e: unknown) => String(e));
      expect([await retrato(a), await retrato(b)], qual).toEqual(antes);
      expect(feito(), qual).toEqual(NADA);
      expect(foi, qual).toBe(semDestino(nome));
      expect(navegador.get(COOKIE_CONTA), qual).toBe(b.acesso);
    }
  });

  it('in English, does nothing for a page of another session and goes to the same place', async () => {
    vi.stubEnv('INGLES', 'ligado');
    navegador.set(COOKIE_LINGUA, 'en');
    const { a, b } = await duas(situacao);
    const antes = [await retrato(a), await retrato(b)];
    expect(await destino(chamar(a.sessaoId, b))).toBe(semDestino(nome));
    expect([await retrato(a), await retrato(b)]).toEqual(antes);
    expect(feito()).toEqual(NADA);
  });

  it('does nothing with the arguments of a page that does not say its session', async () => {
    const { a, b } = await duas(situacao);
    const antes = [await retrato(a), await retrato(b)];
    const livre = acoes[nome as keyof typeof acoes] as (...args: unknown[]) => Promise<unknown>;
    const estado = { erro: null, valores: {}, enviados: 0 };
    for (const args of [[], [form()], [estado, form()], [b.vagaId], [b.vagaId, form()], [b.vagaId, estado, form()]]) {
      const foi = await destino(livre(...args)).catch((e: unknown) => String(e));
      expect([await retrato(a), await retrato(b)]).toEqual(antes);
      expect(feito()).toEqual(NADA);
      expect(foi).toBe(semDestino(nome));
    }
  });

  it('works for a page of the signed-in session, and only on it', async () => {
    const { a, b } = await duas(situacao);
    const antes = [await retrato(a), await retrato(b)];
    await destino(chamar(b.sessaoId, b));
    expect(await retrato(a)).toEqual(antes[0]);
    const mudou = JSON.stringify(await retrato(b)) !== JSON.stringify(antes[1]);
    expect({ mudou, ...feito() }).not.toEqual({ mudou: false, ...NADA });
  });

  it('signed out, goes to the sign-in, whatever the page', async () => {
    const { b } = await duas(situacao);
    navegador.clear();
    for (const pagina of [b.sessaoId, undefined as never]) {
      expect(await destino(chamar(pagina, b))).toBe(nome === 'abriuOLink' ? null : '/entrar');
    }
    expect(feito()).toEqual(NADA);
  });
});

const CONSENTIMENTOS = {
  aceitarConsentimento: { texto: CONSENTIMENTO_VERSAO, campos: { aceito: 'sim', pode_ler: 'sim' } },
  aceitarTudo: { texto: CONSENTIMENTO_VERSAO, campos: { aceito: 'sim' } },
  reaceitarConsentimento: { texto: REACEITE_VERSAO, campos: { resposta: 'sim' } },
} as const;
const NOMES = Object.keys(CONSENTIMENTOS) as (keyof typeof CONSENTIMENTOS)[];

describe.skipIf(semBanco).each(NOMES)('the page and the seal of %s', (nome) => {
  const { texto, campos } = CONSENTIMENTOS[nome];

  it('are two checks: each is for the signed-in session, and the page comes first', async () => {
    const { a, b } = await duas(DA_PAGINA[nome]);
    const antes = [await retrato(a), await retrato(b)];
    const [seloDeA, seloDeB] = [await aceite(texto, a, campos), await aceite(texto, b, campos)];
    const casos: [string, FormData, string][] = [
      [a.sessaoId, seloDeB, '/casa'],
      [a.sessaoId, seloDeA, '/casa'],
      [a.sessaoId, form(campos), '/casa'],
      [b.sessaoId, seloDeA, '/casa?aceite=de-novo'],
      [b.sessaoId, form(campos), '/casa?aceite=de-novo'],
    ];
    for (const [pagina, dados, para] of casos) {
      expect(await destino(acoes[nome](pagina, dados))).toBe(para);
      expect([await retrato(a), await retrato(b)]).toEqual(antes);
    }
    expect(await destino(acoes[nome](b.sessaoId, seloDeB))).toBe('/casa');
    expect(await retrato(a)).toEqual(antes[0]);
    expect((await retrato(b)).sessoes).not.toEqual(antes[1].sessoes);
  });
});

describe.skipIf(semBanco)('erasing the data', () => {
  it('for a page of another session, leaves both accounts, sign-ins, subscriptions and the cookie', async () => {
    const { a, b } = await duas();
    const antes = [await retrato(a), await retrato(b)];
    const foi = await destino(acoes.apagarDados(a.sessaoId, { erro: false }, form())).catch((e: unknown) => String(e));
    expect(stripe.canceladas).toEqual([]);
    for (const p of [a, b]) {
      expect((await sessaoDaConta(p.contaId))?.id).toBe(p.sessaoId);
      const r = await retrato(p);
      expect([r.contas, r.acessos, r.assinaturas].map((l) => l.length)).toEqual([1, 1, 1]);
      expect(r.assinaturas[0]).toContain('"status":"active"');
    }
    expect([await retrato(a), await retrato(b)]).toEqual(antes);
    expect(navegador.get(COOKIE_CONTA)).toBe(b.acesso);
    expect(foi).toBe('/casa');
  });

  it('for its own page, erases that account only, and the cookie goes', async () => {
    const { a, b } = await duas();
    const antes = await retrato(a);
    expect(await destino(acoes.apagarDados(b.sessaoId, { erro: false }, form()))).toBe('/apagado');
    expect(stripe.canceladas).toHaveLength(1);
    expect(await sessaoDaConta(b.contaId)).toBeNull();
    expect(navegador.has(COOKIE_CONTA)).toBe(false);
    expect(await retrato(a)).toEqual(antes);
  });
});

describe.skipIf(semBanco)('an account whose session is gone', () => {
  it.each(Object.keys(DA_PAGINA))('%s: no page is for it', async (nome) => {
    const { a, b } = await duas(DA_PAGINA[nome]);
    await db().update(t.sessoes).set({ apagadaEm: new Date() }).where(eq(t.sessoes.id, b.sessaoId));
    const antes = [await retrato(a), await retrato(b)];
    for (const pagina of [undefined, null, '', b.sessaoId, a.sessaoId]) {
      const foi = await destino(DA_PAGINA[nome].chamar(pagina as string, b));
      expect(foi).toBe(nome === 'abriuOLink' ? null : ['assinar', 'gerirAssinatura'].includes(nome) ? '/casa' : '/entrar');
    }
    expect([await retrato(a), await retrato(b)]).toEqual(antes);
    expect(feito()).toEqual(NADA);
  });
});

/** Two people, each with a question waiting in the general conversation and in their Vaga's. */
async function conversando() {
  const pessoas = await duas({ sessao: { estado: 'interrogando' } });
  for (const { sessaoId, vagaId } of Object.values(pessoas)) {
    const [{ id }] = await db().select().from(t.accomplishments).where(eq(t.accomplishments.sessaoId, sessaoId));
    await gravarPlano(sessaoId, { ...planoVazio(), assunto: { tipo: 'accomplishment', id, objetivo: [], desde: 0 } });
    await abrirConversaDaVaga(sessaoId, vagaId);
    await registrarMensagem(sessaoId, { papel: 'assistente', conteudo: 'Onde você usou Kafka?', vagaId });
  }
  return pessoas;
}

/** Every kind of turn the chat sends. */
const TURNOS: Record<string, object> = {
  resposta: { tipo: 'resposta', texto: 'Foram uns 10 pedidos, uma resposta inventada.' },
  pular: { tipo: 'pular' },
  continuar: { tipo: 'continuar' },
  'continuar, de novo': { tipo: 'continuar', deNovo: true },
  escolher: { tipo: 'escolher', id: '00000000-0000-4000-8000-000000000000' },
};

const pedido = (corpo: unknown) =>
  new Request('http://localhost:3000/x', { method: 'POST', body: typeof corpo === 'string' ? corpo : JSON.stringify(corpo) });

const CONVERSAS: Record<string, (corpo: unknown, p: Pessoa) => Promise<Response>> = {
  'the general conversation': (corpo) => chat(pedido(corpo)),
  'the conversation of a Vaga': (corpo, p) => chatDaVaga(pedido(corpo), { params: Promise.resolve({ id: p.vagaId }) }),
};

/** A turn is over once its stream is. */
async function status(resposta: Promise<Response>): Promise<number> {
  const r = await resposta;
  await r.text();
  return r.status;
}

describe.skipIf(semBanco).each(Object.keys(CONVERSAS))('%s', (nome) => {
  const enviar = CONVERSAS[nome];

  it.each(Object.keys(TURNOS))('%s: a page of another session is a 403, and nothing happens', async (tipo) => {
    const { a, b } = await conversando();
    const antes = [await retrato(a), await retrato(b)];
    for (const [qual, daPagina] of Object.entries(OUTRAS(a, b))) {
      const codigo = await status(enviar({ ...TURNOS[tipo], daPagina }, b));
      expect([await retrato(a), await retrato(b)], qual).toEqual(antes);
      expect(feito(), qual).toEqual(NADA);
      expect(codigo, qual).toBe(403);
    }
    expect(await status(enviar(TURNOS[tipo], b))).toBe(403);
    expect([await retrato(a), await retrato(b)]).toEqual(antes);
  });

  it.each(Object.keys(TURNOS))('%s: a page of the signed-in session starts the turn, on it only', async (tipo) => {
    const { a, b } = await conversando();
    const antes = [await retrato(a), await retrato(b)];
    expect(await status(enviar({ ...TURNOS[tipo], daPagina: b.sessaoId }, b))).toBe(200);
    const { deNovo, ...entrada } = TURNOS[tipo] as { deNovo?: true };
    const vagaId = nome === 'the conversation of a Vaga' ? b.vagaId : null;
    expect(comecou.turno.mock.calls).toEqual([[b.sessaoId, entrada, expect.objectContaining({ vagaId })]]);
    expect(await retrato(a)).toEqual(antes[0]);
    const depois = await retrato(b);
    if (tipo === 'resposta') expect(depois.mensagens.join()).toContain('uma resposta inventada');
    if (deNovo) expect(depois.eventos.length).toBe(antes[1].eventos.length + 1);
  });

  it('is a 403 too, never a 409, while a turn runs or when the session is not talking', async () => {
    const { a, b } = await conversando();
    let soltar = () => {};
    const rodando = emSerie(b.sessaoId, () => new Promise<void>((r) => (soltar = r)));
    const antes = await retrato(b);
    expect(ocupada(b.sessaoId)).toBe(true);
    expect(await status(enviar({ tipo: 'pular', daPagina: a.sessaoId }, b))).toBe(403);
    expect(await retrato(b)).toEqual(antes);
    expect(await status(enviar({ tipo: 'pular', daPagina: b.sessaoId }, b))).toBe(409);
    soltar();
    await rodando;

    await db().update(t.sessoes).set({ estado: 'novo' }).where(eq(t.sessoes.id, b.sessaoId));
    expect(await status(enviar({ tipo: 'pular', daPagina: a.sessaoId }, b))).toBe(403);
    expect(await status(enviar({ tipo: 'pular', daPagina: b.sessaoId }, b))).toBe(409);
  });

  it('is a 403 too, never a 409, once the conversation ended', async () => {
    // With no subject, both ended (V6).
    const { a, b } = await duas();
    const antes = [await retrato(a), await retrato(b)];
    for (const tipo of Object.keys(TURNOS)) {
      expect(await status(enviar({ ...TURNOS[tipo], daPagina: a.sessaoId }, b)), tipo).toBe(403);
    }
    expect([await retrato(a), await retrato(b)]).toEqual(antes);
    expect(await status(enviar({ tipo: 'pular', daPagina: b.sessaoId }, b))).toBe(409);
    expect(feito()).toEqual(NADA);
  });

  it('what is not JSON or not a turn is still a 400', async () => {
    const { b } = await conversando();
    expect(await status(enviar('{', b))).toBe(400);
    expect(await status(enviar('', b))).toBe(400);
    expect(await status(enviar({ tipo: 'nada', daPagina: b.sessaoId }, b))).toBe(400);
    expect(await status(enviar({ tipo: 'resposta', texto: ' ', daPagina: b.sessaoId }, b))).toBe(400);
    expect(comecou.turno).not.toHaveBeenCalled();
  });

  it('signed out is a 401, and without a subscription a 402, whatever the page', async () => {
    const { a, b } = await duas({ semAssinatura: true });
    for (const p of [a, b]) expect(await status(enviar({ tipo: 'pular', daPagina: p.sessaoId }, b))).toBe(402);
    navegador.clear();
    for (const p of [a, b]) expect(await status(enviar({ tipo: 'pular', daPagina: p.sessaoId }, b))).toBe(401);
  });
});

describe.skipIf(semBanco)('the Vaga of a conversation', () => {
  it('that is not of the signed-in session is still a 404 for its own page', async () => {
    const { a, b } = await duas();
    const r = chatDaVaga(pedido({ tipo: 'pular', daPagina: b.sessaoId }), { params: Promise.resolve({ id: a.vagaId }) });
    expect(await status(r)).toBe(404);
    expect(comecou.turno).not.toHaveBeenCalled();
  });
});

describe.skipIf(semBanco)('leaving the end section', () => {
  it('for a page of another session is a 403, and neither session ends', async () => {
    const { a, b } = await duas();
    const antes = [await retrato(a), await retrato(b)];
    const corpos: [string, unknown][] = Object.entries(OUTRAS(a, b)).map(([qual, daPagina]) => [qual, { daPagina }]);
    for (const [qual, corpo] of [...corpos, ['no body', ''], ['not JSON', b.sessaoId], ['JSON null', 'null'], ['only the id', JSON.stringify(b.sessaoId)]] as const) {
      const codigo = await status(fim(pedido(corpo)));
      expect([await retrato(a), await retrato(b)], qual).toEqual(antes);
      expect(codigo, qual).toBe(403);
    }
  });

  it('for its own page ends that session only, from a text/plain body', async () => {
    const { a, b } = await duas();
    const antes = await retrato(a);
    const beacon = pedido({ daPagina: b.sessaoId });
    expect(beacon.headers.get('content-type')).toContain('text/plain');
    expect(await status(fim(beacon))).toBe(204);
    expect((await sessaoDaConta(b.contaId))?.estado).toBe('encerrado');
    expect(await retrato(a)).toEqual(antes);
  });

  it('keeps its 401, 402 and 409', async () => {
    const { b } = await duas({ sessao: { textoConsentimentoVersao: 'rodada-v1' } });
    expect(await status(fim(pedido({ daPagina: b.sessaoId })))).toBe(409);
    const semAssinatura = await duas({ semAssinatura: true });
    expect(await status(fim(pedido({ daPagina: semAssinatura.b.sessaoId })))).toBe(402);
    navegador.clear();
    expect(await status(fim(pedido({ daPagina: b.sessaoId })))).toBe(401);
  });
});

describe('every file of actions', () => {
  it('is the app\'s, with the lists above, the panel\'s, or the language\'s, which only sets this browser\'s cookie', () => {
    const src = path.join(process.cwd(), 'src');
    const arquivos = readdirSync(src, { recursive: true, encoding: 'utf8' })
      .filter((f) => /\.tsx?$/.test(f) && !f.endsWith('.test.ts'))
      .filter((f) => /^\s*['"]use server['"];/m.test(readFileSync(path.join(src, f), 'utf8')))
      .map((f) => f.replaceAll('\\', '/'));
    expect(arquivos.sort()).toEqual(['app/admin/acoes.ts', 'app/casa/acoes.ts', 'lingua/acoes.ts']);
  });
});

describe('every route of /casa that takes a POST', () => {
  it('is one of the three above', () => {
    const casa = path.join(process.cwd(), 'src/app/casa');
    const rotas = readdirSync(casa, { recursive: true, encoding: 'utf8' })
      .filter((f) => path.basename(f) === 'route.ts')
      .filter((f) => /export (async function|const) (POST|PUT|PATCH|DELETE)\b/.test(readFileSync(path.join(casa, f), 'utf8')))
      .map((f) => f.replaceAll('\\', '/'));
    expect(rotas.sort()).toEqual(['chat/route.ts', 'fim/route.ts', 'vagas/[id]/chat/route.ts']);
  });
});
