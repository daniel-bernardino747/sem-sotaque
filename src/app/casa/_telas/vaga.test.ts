// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { randomUUID } from 'node:crypto';

import { asc, eq, sql } from 'drizzle-orm';
import { prerender } from 'react-dom/static';
import { afterAll, afterEach, beforeEach, describe, expect, inject, it, vi } from 'vitest';

import { VIEWPORT_CLARO } from '@/app/_visual/viewport';
import { assinarConta } from '@/assinatura/falso';
import {
  confirmarVaga,
  corpusDaSessao,
  criarAccomplishment,
  criarAffiliation,
  criarGeracao,
  criarVaga,
  entrar,
  entregarSelection,
  gravarCabecalho,
  gravarLeitura,
  gravarTentativa,
  registrarConsentimento,
  responderConsentimentoVagas,
  sessaoDaConta,
  type LinhaDoMapaGravada,
} from '@/db';
import { db, fecharDb } from '@/db/client';
import { geracoes, requisitos, sessoes } from '@/db/schema';
import { STACK_LABEL } from '@/geracao/checagens';
import sample from '@/render/__fixtures__/sample-selection.json';

/** The browser's cookies, as `next/headers` would read them in a request. */
const navegador = new Map<string, string>();
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (nome: string) => (navegador.has(nome) ? { name: nome, value: navegador.get(nome) } : undefined),
  }),
}));
// `connection()` marks a page as per request; outside a request it throws.
vi.mock('next/server', async (original) => ({ ...(await original<object>()), connection: async () => {} }));
// The waiting screen asks the router to read the page again.
vi.mock('next/navigation', async (original) => ({ ...(await original<object>()), useRouter: () => ({ refresh() {} }) }));
// The generation, fake and never done: what starts one is the app's own (`segundo-plano.ts`), so it is counted as it is.
const gerarCurriculo = vi.fn((_sessaoId: string, _geracaoId: string) => new Promise<never>(() => {}));
vi.mock('@/geracao/pipeline', async (original) => ({ ...(await original<object>()), gerarCurriculo }));

const { COOKIE_CONTA } = await import('@/conta/acesso');
const { COOKIE_LINGUA } = await import('@/lingua/servidor');
const paginaDaVaga = await import('../vagas/[id]/page');

const semBanco = !inject('bancoDisponivel');
afterAll(fecharDb);
beforeEach(() => {
  navegador.clear();
  gerarCurriculo.mockClear();
});
afterEach(() => vi.unstubAllEnvs());

const html = async (no: Parameters<typeof prerender>[0]) => new Response((await prerender(no)).prelude).text();
const pagina = (id: string, busca: { salvo?: string } = {}) =>
  paginaDaVaga.default({ params: Promise.resolve({ id }), searchParams: Promise.resolve(busca) });
/** The screen, without the frame around it. */
const abrir = async (id: string, busca?: { salvo?: string }) => /<main[\s\S]*<\/main>/.exec(await html(await pagina(id, busca)))![0];
/** What is said on a page, without its markup. */
const texto = (trecho: string) =>
  trecho.replace(/<script[\s\S]*?<\/script>|<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const emIngles = () => {
  vi.stubEnv('INGLES', 'ligado');
  navegador.set(COOKIE_LINGUA, 'en');
};

/** Each panel, which one is open and how many are hidden. What comes after the panels is in neither. */
function paineis(tela: string) {
  const [, curriculo, pede] = tela.split(/(?=<div [^>]*role="tabpanel")/);
  const escondido = (trecho: string) => /^<div [^>]*\bhidden\b/.test(trecho);
  return {
    curriculo,
    pede: pede.split(/<div><button [^>]*>(?:Apagar esta vaga|Delete this job)/)[0],
    aberta: escondido(curriculo) ? 'pede' : 'curriculo',
    escondidos: [curriculo, pede].filter(escondido).length,
  };
}

/** An invented person, signed in, with one story and one confirmed Vaga that asks for `pede`. */
async function pessoa({ topo = true, pede = ['Kafka', 'Go'], lingua = 'en' as 'en' | 'pt' | 'outra' } = {}) {
  const r = await entrar({ provedor: 'github', idNoProvedor: `vaga-${randomUUID()}`, email: null, nome: 'Inventada' });
  if (r.tipo !== 'entrou') throw new Error(r.tipo);
  await assinarConta(r.conta.id);
  const { id } = (await sessaoDaConta(r.conta.id))!;
  await registrarConsentimento(id, 'v4');
  await responderConsentimentoVagas(id, true);
  await db().update(sessoes).set({ estado: 'pronto' }).where(eq(sessoes.id, id));
  if (topo) await gravarCabecalho(id, { nome: 'Ada Teste', email: 'ada@example.com', linkedin: 'linkedin.com/in/ada', github: null, local: 'Recife, Brazil' });
  const loja = await criarAffiliation(id, { organizacao: 'Loja Inventada', cargo: 'Dev', periodoInicio: '2021-03', periodoConfirmado: true });
  const fila = await criarAccomplishment(id, { affiliationId: loja.id, tipo: 'engineering', enunciado: 'A fila atrasava toda noite, e refiz o serviço em Go.' });
  const criada = await criarVaga(id, { texto: 'Lumen Inventada is hiring.', empresa: 'Lumen Inventada', cargo: 'Backend Engineer', link: null });
  if (criada.tipo !== 'criada') throw new Error(criada.tipo);
  const vaga = criada.vaga.id;
  await gravarLeitura(vaga, {
    empresa: null,
    cargo: null,
    senioridade: null,
    lingua,
    requisitos: pede.map((t) => ({ texto: t, tipo: 'obrigatorio' as const, accomplishmentIds: t === 'Go' ? [fila.id] : [] })),
    rascunhos: [],
  });
  await confirmarVaga(id, vaga, { empresa: 'Lumen Inventada', cargo: 'Backend Engineer', respostas: new Map() });
  navegador.set(COOKIE_CONTA, r.acesso);
  return { id, vaga, fila: fila.id, acesso: r.acesso };
}
type Pessoa = Awaited<ReturnType<typeof pessoa>>;

const pedidosDe = (p: Pessoa) => db().select().from(requisitos).where(eq(requisitos.vagaId, p.vaga)).orderBy(asc(requisitos.ordem));

/** The person says they used what is missing: the Vaga's conversation has a question. */
async function jaUsei(p: Pessoa, pedido: string) {
  const alvo = (await pedidosDe(p)).find((q) => q.texto === pedido)!;
  await confirmarVaga(p.id, p.vaga, { empresa: 'Lumen Inventada', cargo: 'Backend Engineer', respostas: new Map([[alvo.id, 'ja_usei']]) });
}

const NAO_COBERTO = { accomplishmentId: null, naStack: false };

/** A version of the Vaga's résumé, with one bullet and the stack line: ready, or left running. */
async function versao(
  p: Pessoa,
  { entregue = true, mapa }: { entregue?: boolean; mapa?: (pedido: string) => Omit<LinhaDoMapaGravada, 'requisitoId'> } = {},
) {
  const geracao = (await criarGeracao(p.id, p.vaga))!;
  if (!entregue) return geracao.id;
  const entries = [
    { source: p.fila, text: 'Cut the queue from 4h to 25min.' },
    { source: p.fila, label: STACK_LABEL, text: 'Go, Redis, Terraform.' },
  ];
  const json = { ...sample, sections: [{ title: 'Experience', groups: [{ entries }] }] };
  const pdf = Buffer.from(`%PDF-fake ${geracao.versao}`);
  const selectionId = await gravarTentativa(p.id, geracao.id, { json, tentativa: 1, violacoes: {}, aprovada: true, pdf, medida: {} });
  const linhas = mapa && (await pedidosDe(p)).map((q) => ({ requisitoId: q.id, ...mapa(q.texto) }));
  await entregarSelection(p.id, geracao.id, { selectionId, revisar: false, evento: {}, mapa: linhas });
  return geracao.id;
}

async function falhada(p: Pessoa, erro = 'falhou') {
  await db().update(geracoes).set({ erro }).where(eq(geracoes.id, await versao(p, { entregue: false })));
}

/** Every row of this session, in every table that has one: other test files share the database. */
async function retrato(sessaoId: string) {
  const tabelas = await db().execute<{ nome: string }>(
    sql`select table_name as nome from information_schema.columns where table_schema = 'public' and column_name = 'sessao_id'`,
  );
  const linhas: Record<string, unknown> = {
    sessoes: await db().select().from(sessoes).where(eq(sessoes.id, sessaoId)),
    // With the metrics, which have no session of their own.
    corpus: await corpusDaSessao(sessaoId),
  };
  for (const { nome } of tabelas) {
    linhas[nome] = await db().execute(sql`select t::text from ${sql.identifier(nome)} t where sessao_id = ${sessaoId} order by 1`);
  }
  return linhas;
}

describe.skipIf(semBanco)('a confirmed Vaga', () => {
  it('is on the new frame, with the way back, the role and the company above two tabs', async () => {
    const p = await pessoa();
    expect(await html(await pagina(p.vaga))).toContain('clio-app');
    expect(paginaDaVaga.viewport).toEqual(VIEWPORT_CLARO);
    const tela = await abrir(p.vaga);
    expect(texto(tela.slice(0, tela.indexOf('role="tabpanel"')))).toMatch(
      /^Todas as vagas Backend Engineer Lumen Inventada Currículo O que a vaga pede/,
    );
    expect(tela).toMatch(/<h1 lang="en">Backend Engineer<\/h1>/);
    expect(tela).not.toMatch(/class="(envio|campo|primario|vazado|subtitulo|dica|discreto)[ "]/);
  });

  it('Tab stops at the open tab only, each tab names its panel, and only one panel is shown', async () => {
    const p = await pessoa();
    const tela = await abrir(p.vaga);
    expect(tela).toMatch(/<div (?=[^>]*role="tablist")[^>]*aria-label="Esta vaga"/);
    const atributo = (tag: string, nome: string) => new RegExp(`\\b${nome}="([^"]+)"`, 'i').exec(tag)![1];
    const abas = [...tela.matchAll(/<button [^>]*role="tab"[^>]*>/g)].map(([tag]) => tag);
    expect(abas.map((tag) => [atributo(tag, 'aria-selected'), atributo(tag, 'tabindex')])).toEqual([
      ['true', '0'],
      ['false', '-1'],
    ]);
    const dosPaineis = [...tela.matchAll(/<div [^>]*role="tabpanel"[^>]*>/g)].map(([tag]) => [atributo(tag, 'aria-labelledby'), atributo(tag, 'id')]);
    expect(dosPaineis).toEqual(abas.map((tag) => [atributo(tag, 'id'), atributo(tag, 'aria-controls')]));
    expect(paineis(tela)).toMatchObject({ aberta: 'curriculo', escondidos: 1 });
  });

  it.each(['pt', 'en'])('never speaks of ATS, in any state (interface in %s)', async (lingua) => {
    if (lingua === 'en') emIngles();
    const p = await pessoa();
    const telas = [await abrir(p.vaga)];
    await versao(p, { mapa: () => NAO_COBERTO });
    telas.push(await abrir(p.vaga));
    await falhada(p);
    telas.push(await abrir(p.vaga));
    await db().update(geracoes).set({ erro: null }).where(eq(geracoes.vagaId, p.vaga));
    telas.push(await abrir(p.vaga));
    for (const tela of telas) expect(tela).not.toMatch(/\bATS\b|applicant tracking/i);
  });

  it('what was saved is said where it was marked, with that tab open', async () => {
    const p = await pessoa();
    const tela = await abrir(p.vaga, { salvo: '1' });
    expect(paineis(tela)).toMatchObject({ aberta: 'pede', escondidos: 1 });
    expect(paineis(tela).pede).toMatch(/<p [^>]*role="status"[^>]*>Salvo\.<\/p>/);
    expect(texto(paineis(tela).pede)).toContain('Confira a empresa e o cargo');
    expect(await abrir(p.vaga)).not.toContain('Salvo.');
  });

  it('can be erased from either tab, so the button is in neither', async () => {
    const p = await pessoa();
    const tela = await abrir(p.vaga);
    expect(tela).toMatch(/class="c-link c-risco"[^>]*>Apagar esta vaga/);
    expect(paineis(tela).curriculo + paineis(tela).pede).not.toContain('Apagar esta vaga');
  });

  it('a posting in Portuguese still warns that the résumé is in English', async () => {
    const p = await pessoa({ lingua: 'pt' });
    const tela = await abrir(p.vaga);
    expect(tela.slice(0, tela.indexOf('role="tablist"'))).toContain('Esta vaga é em português, mas o currículo que eu faço é sempre em inglês.');
    expect(tela).toMatch(/<h1 lang="pt-BR">/);
  });

  it('is in English too, and the posting keeps its own language', async () => {
    const p = await pessoa({ lingua: 'pt' });
    await jaUsei(p, 'Kafka');
    emIngles();
    const tela = texto(await abrir(p.vaga, { salvo: '1' }));
    for (const dito of ['All jobs', 'Résumé What the job asks for', 'Talk about this job', '1 open question', 'Saved.', 'Delete this job']) {
      expect(tela).toContain(dito);
    }
    expect(tela).not.toMatch(/\bvagas?\b|currículo|gerar|pergunta|salv[ao]/i);
  });
});

describe.skipIf(semBanco)('what the job asks for', () => {
  /** Each thing asked for, as the tab says it. */
  const pedidos = (tela: string) =>
    [.../<ul class="clio-vaga-pedidos">([\s\S]*?)<\/ul>/.exec(paineis(tela).pede)![1].matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => m[1]);

  it('with a résumé, says the line that answers each thing, or "not covered" in words, not only in red', async () => {
    const p = await pessoa();
    await versao(p, { mapa: (q) => (q === 'Go' ? { accomplishmentId: p.fila, naStack: false } : NAO_COBERTO) });
    const tela = await abrir(p.vaga);
    const [kafka, go] = pedidos(tela);
    expect(texto(kafka)).toBe('Kafka Não coberto');
    expect(kafka).toMatch(/<span class="c-etiqueta c-falta">Não coberto<\/span>/);
    expect(kafka).toMatch(/lang="en"><strong>Kafka</);
    expect(texto(go)).toBe('Go Cut the queue from 4h to 25min.');
    expect(go).toMatch(/<p (?=[^>]*lang="en")[^>]*>Cut the queue/);
    // In sight: nothing to open.
    expect(tela.slice(tela.indexOf('clio-vaga-pedidos'))).not.toContain('<details');
  });

  it('one answered only by the stack line is covered, without a bullet', async () => {
    const p = await pessoa({ pede: ['Terraform', 'Kubernetes'] });
    await versao(p, { mapa: (q) => (q === 'Terraform' ? { accomplishmentId: p.fila, naStack: true } : NAO_COBERTO) });
    expect(pedidos(await abrir(p.vaga)).map(texto)).toEqual(['Terraform Tech stack: Go, Redis, Terraform.', 'Kubernetes Não coberto']);
  });

  it('what is not covered leads to this Vaga\'s conversation only while it has a question', async () => {
    const p = await pessoa();
    await versao(p, { mapa: () => NAO_COBERTO });
    const sem = texto(paineis(await abrir(p.vaga)).pede);
    expect(sem).toContain('eu não invento. Se você já fez, me conte na conversa e gere de novo.');
    expect(sem).toContain('Nenhuma pergunta em aberto');
    expect(sem).not.toContain('Conversar sobre esta vaga');

    await jaUsei(p, 'Kafka');
    const com = texto(paineis(await abrir(p.vaga)).pede);
    expect(com).toContain('eu não invento. Se você já fez, me conte na conversa da vaga.');
    expect(com).toContain('1 pergunta em aberto');
    expect(com).toContain('Conversar sobre esta vaga');
  });

  it('with all of it covered, does not explain what is not', async () => {
    const p = await pessoa({ pede: ['Go'] });
    await versao(p, { mapa: () => ({ accomplishmentId: p.fila, naStack: false }) });
    expect(await abrir(p.vaga)).not.toContain('Não coberto');
  });

  it('without a map, says what the reading found', async () => {
    const p = await pessoa();
    const antes = texto(paineis(await abrir(p.vaga)).pede);
    expect(antes).toContain('A vaga pede 2 coisas. 1 já estão no que você me contou. O que já está coberto Go');
    await versao(p);
    expect(texto(paineis(await abrir(p.vaga)).pede)).toContain('A vaga pede 2 coisas.');
  });

  it('says it in English too', async () => {
    const p = await pessoa();
    await versao(p, { mapa: () => NAO_COBERTO });
    emIngles();
    const semPergunta = texto(paineis(await abrir(p.vaga)).pede);
    expect(semPergunta).toContain('Kafka Not covered Go Not covered Not covered means nothing you told me shows it');
    expect(semPergunta).toContain('tell me in the interview and generate it again.');
    await jaUsei(p, 'Kafka');
    expect(texto(paineis(await abrir(p.vaga)).pede)).toContain('tell me in this job’s interview.');
  });
});
