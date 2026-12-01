// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { asc, eq } from 'drizzle-orm';
import { afterAll, beforeEach, describe, expect, inject, it, vi } from 'vitest';

import { assinarConta } from '@/assinatura/falso';
import { criarVaga, entrar, responderConsentimentoVagas, sessaoDaConta } from '@/db';
import { db, fecharDb } from '@/db/client';
import * as t from '@/db/schema';

/** The browser's cookies, as `next/headers` would read them in a request. */
const navegador = new Map<string, string>();
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (nome: string) => (navegador.has(nome) ? { name: nome, value: navegador.get(nome) } : undefined),
    delete: () => {},
  }),
}));

// What would call the model: none of it may start.
const comecou = vi.hoisted(() => ({
  garantirGeracao: vi.fn(),
  novaGeracao: vi.fn(),
  garantirLeitura: vi.fn(),
  importarCurriculo: vi.fn(),
  turnoEmFluxo: vi.fn(async () => new Response(null, { status: 200 })),
}));
vi.mock('@/geracao/segundo-plano', () => ({ garantirGeracao: comecou.garantirGeracao, novaGeracao: comecou.novaGeracao }));
vi.mock('@/vaga', () => ({ garantirLeitura: comecou.garantirLeitura }));
vi.mock('@/import', async (original) => ({ ...(await original<object>()), importarCurriculo: comecou.importarCurriculo }));
vi.mock('@/app/casa/_chat', () => ({ turnoEmFluxo: comecou.turnoEmFluxo }));

const { COOKIE_CONTA } = await import('./acesso');
const { POST: chat } = await import('@/app/casa/chat/route');
const { POST: chatDaVaga } = await import('@/app/casa/vagas/[id]/chat/route');
const { POST: fim } = await import('@/app/casa/fim/route');
const { GET: exportar } = await import('@/app/casa/exportar/arquivo/route');
const acoes = await import('@/app/casa/acoes');

const semBanco = !inject('bancoDisponivel');
afterAll(fecharDb);
beforeEach(() => {
  navegador.clear();
  vi.clearAllMocks();
});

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

function form(campos: Record<string, string> = {}): FormData {
  const f = new FormData();
  for (const [nome, valor] of Object.entries(campos)) f.set(nome, valor);
  return f;
}

/** Each consent a subscriber may still owe (`antesDaCasa`). */
const PENDENTES = {
  consentimento: { estado: 'novo', textoConsentimentoVersao: null, consentiuEm: null },
  consentimento_completo: { estado: 'pronto', textoConsentimentoVersao: 'rodada-v1', consentiuEm: new Date() },
  reconsentimento: { estado: 'interrogando', textoConsentimentoVersao: 'v1', consentiuEm: new Date() },
} as const;
const EM_DIA = { estado: 'pronto', textoConsentimentoVersao: 'v4', consentiuEm: new Date() } as const;

/** An invented subscriber, signed in, with a confirmed Vaga, in the given state. */
async function pessoa(sessaoEm: (typeof PENDENTES)[keyof typeof PENDENTES] | typeof EM_DIA) {
  const r = await entrar({ provedor: 'github', idNoProvedor: `portao-${crypto.randomUUID()}`, email: null, nome: 'Inventada' });
  if (r.tipo !== 'entrou') throw new Error(r.tipo);
  await assinarConta(r.conta.id);
  const { id } = (await sessaoDaConta(r.conta.id))!;
  await db().update(t.sessoes).set(EM_DIA).where(eq(t.sessoes.id, id));
  await responderConsentimentoVagas(id, true);
  const criacao = await criarVaga(id, { texto: 'Acme is hiring a Backend Engineer.', empresa: null, cargo: null, link: null });
  if (criacao.tipo !== 'criada') throw new Error(criacao.tipo);
  await db().update(t.vagas).set({ estagio: 'confirmada' }).where(eq(t.vagas.id, criacao.vaga.id));
  await db().update(t.sessoes).set(sessaoEm).where(eq(t.sessoes.id, id));
  navegador.set(COOKIE_CONTA, r.acesso);
  return { contaId: r.conta.id, sessaoId: id, vagaId: criacao.vaga.id };
}

/** What the session has, to compare before and after. */
async function retrato(sessaoId: string) {
  const [sessao] = await db().select().from(t.sessoes).where(eq(t.sessoes.id, sessaoId));
  const vagas = await db().select().from(t.vagas).where(eq(t.vagas.sessaoId, sessaoId)).orderBy(asc(t.vagas.id));
  const eventos = await db().select().from(t.eventos).where(eq(t.eventos.sessaoId, sessaoId)).orderBy(asc(t.eventos.id));
  const mensagens = await db().select().from(t.mensagens).where(eq(t.mensagens.sessaoId, sessaoId)).orderBy(asc(t.mensagens.id));
  const geracoes = await db().select().from(t.geracoes).where(eq(t.geracoes.sessaoId, sessaoId)).orderBy(asc(t.geracoes.id));
  return { sessao, vagas, eventos, mensagens, geracoes };
}

const CABECALHO = { nome: 'Pessoa Inventada', email: 'inventada@example.com' };

/** The actions that need every consent answered, each with something it could act on. */
const COM_PORTAO: Record<string, (pagina: string, vagaId: string) => Promise<unknown>> = {
  enviarCurriculo: (pagina) => acoes.enviarCurriculo(pagina, { erro: null, texto: '' }, form({ texto: 'Um currículo inventado. '.repeat(40) })),
  enviarArquivoDoCorpus: (pagina) => acoes.enviarArquivoDoCorpus(pagina, { erro: null, razao: null }, form()),
  comecarPerguntas: (pagina) => acoes.comecarPerguntas(pagina),
  terminar: (pagina) => acoes.terminar(pagina),
  continuarConversa: (pagina) => acoes.continuarConversa(pagina, form()),
  contarAlgo: (pagina) => acoes.contarAlgo(pagina, form()),
  enviarCabecalho: (pagina) => acoes.enviarCabecalho(pagina, { erro: null } as never, form(CABECALHO)),
  gerarDeNovo: (pagina) => acoes.gerarDeNovo(pagina),
  tentarDeNovo: (pagina) => acoes.tentarDeNovo(pagina),
  enviarIndicacoes: (pagina) => acoes.enviarIndicacoes(pagina, {} as never, form()),
  enviarOpiniao: (pagina) => acoes.enviarOpiniao(pagina, {} as never, form({ comentario: 'Uma opinião inventada.' })),
  responderVagas: (pagina) => acoes.responderVagas(pagina, form({ resposta: 'sim' })),
  colarVaga: (pagina) => acoes.colarVaga(pagina, {} as never, form({ texto: 'Acme is hiring. '.repeat(40) })),
  lerDeNovo: (pagina, vagaId) => acoes.lerDeNovo(pagina, vagaId),
  confirmarVaga: (pagina, vagaId) => acoes.confirmarVaga(pagina, vagaId, {} as never, form({ empresa: 'Acme', cargo: 'Backend Engineer' })),
  gerarParaAVaga: (pagina, vagaId) => acoes.gerarParaAVaga(pagina, vagaId),
  enviarCabecalhoDaVaga: (pagina, vagaId) => acoes.enviarCabecalhoDaVaga(pagina, vagaId, { erro: null } as never, form(CABECALHO)),
  tentarDeNovoNaVaga: (pagina, vagaId) => acoes.tentarDeNovoNaVaga(pagina, vagaId),
  conversarSobreAVaga: (pagina, vagaId) => acoes.conversarSobreAVaga(pagina, vagaId),
};

/** The others, and why each does not need it. `mudarLeitura` has its own tests below. */
const SEM_PORTAO = {
  aceitarConsentimento: 'answers a consent',
  aceitarTudo: 'answers a consent',
  reaceitarConsentimento: 'answers a consent',
  mudarLeitura: 'turning it off is always open',
  apagarDados: 'erasing is always open',
  apagarVaga: 'erasing is always open',
  sairDaConta: 'signing out is always open',
  assinar: 'comes before the consent',
  gerirAssinatura: 'the subscription is the account’s',
  abriuOLink: 'only says the page was opened',
  salvarConfiguracao: 'only in MODO=local, which has no consent',
};

const casos = Object.entries(PENDENTES).map(([nome, estado]) => ({ nome, estado }));

describe('every action is in one of the lists', () => {
  it('so a new one has to choose', () => {
    const exportadas = Object.keys(acoes).filter((nome) => typeof acoes[nome as keyof typeof acoes] === 'function');
    expect([...Object.keys(COM_PORTAO), ...Object.keys(SEM_PORTAO)].sort()).toEqual(exportadas.sort());
  });
});

describe.skipIf(semBanco).each(casos)('with the answer to $nome pending', ({ estado }) => {
  it.each(Object.keys(COM_PORTAO))('%s goes to the home, changes nothing and starts nothing', async (nome) => {
    const p = await pessoa(estado);
    const antes = await retrato(p.sessaoId);
    expect(await destino(COM_PORTAO[nome](p.sessaoId, p.vagaId))).toBe('/casa');
    expect(await retrato(p.sessaoId)).toEqual(antes);
    for (const inicio of Object.values(comecou)) expect(inicio).not.toHaveBeenCalled();
  });

  it('both conversations and the end are a 409, and change and start nothing', async () => {
    const p = await pessoa(estado);
    const antes = await retrato(p.sessaoId);
    const pedido = () => new Request('http://localhost:3000/x', { method: 'POST', body: JSON.stringify({ tipo: 'nada', daPagina: p.sessaoId }) });
    expect((await chat(pedido())).status).toBe(409);
    expect((await chatDaVaga(pedido(), { params: Promise.resolve({ id: p.vagaId }) })).status).toBe(409);
    expect((await fim(pedido())).status).toBe(409);
    expect(await retrato(p.sessaoId)).toEqual(antes);
    expect(comecou.turnoEmFluxo).not.toHaveBeenCalled();
  });

  it('the reading can be turned off, but not on', async () => {
    const p = await pessoa(estado);
    const podeLerEm = async () => (await retrato(p.sessaoId)).sessao.podeLerEm;
    await destino(acoes.mudarLeitura(p.sessaoId, form({ leitura: 'ligar' })));
    expect(await podeLerEm()).toBeNull();
    await db().update(t.sessoes).set({ podeLerEm: new Date() }).where(eq(t.sessoes.id, p.sessaoId));
    await destino(acoes.mudarLeitura(p.sessaoId, form({ leitura: 'desligar' })));
    expect(await podeLerEm()).toBeNull();
  });

  it('a Vaga can be erased, and the Corpus downloaded', async () => {
    const p = await pessoa(estado);
    expect((await exportar()).status).toBe(200);
    await destino(acoes.apagarVaga(p.sessaoId, p.vagaId));
    const [vaga] = await db().select().from(t.vagas).where(eq(t.vagas.id, p.vagaId));
    expect(vaga?.apagadaEm ?? 'gone').not.toBeNull();
  });
});

describe.skipIf(semBanco)('with every consent answered', () => {
  it('the actions, both conversations and the reading work', async () => {
    const p = await pessoa(EM_DIA);
    expect(await destino(acoes.lerDeNovo(p.sessaoId, p.vagaId))).toBe(`/casa/vagas/${p.vagaId}`);
    expect(comecou.garantirLeitura).toHaveBeenCalledWith(p.sessaoId, p.vagaId, { deNovo: true });
    const pedido = () => new Request('http://localhost:3000/x', { method: 'POST', body: JSON.stringify({ daPagina: p.sessaoId }) });
    // A conversation that ended takes no turn (V6): both are open here.
    await db().update(t.sessoes).set({ estado: 'interrogando' }).where(eq(t.sessoes.id, p.sessaoId));
    expect((await chat(pedido())).status).toBe(200);
    // The Vaga's opens with its button, on a gap the person already used.
    await db()
      .insert(t.requisitos)
      .values({ vagaId: p.vagaId, sessaoId: p.sessaoId, texto: 'Kafka', tipo: 'obrigatorio', lacuna: true, resposta: 'ja_usei' });
    await destino(acoes.conversarSobreAVaga(p.sessaoId, p.vagaId));
    expect((await chatDaVaga(pedido(), { params: Promise.resolve({ id: p.vagaId }) })).status).toBe(200);
    await destino(acoes.mudarLeitura(p.sessaoId, form({ leitura: 'ligar' })));
    expect((await retrato(p.sessaoId)).sessao.podeLerEm).not.toBeNull();
    expect((await fim(pedido())).status).toBe(204);
  });
});
