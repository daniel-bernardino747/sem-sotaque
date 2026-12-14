// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { asc, eq, sql } from 'drizzle-orm';
import { prerender } from 'react-dom/static';
import { afterAll, afterEach, beforeEach, describe, expect, inject, it, vi } from 'vitest';

import { assinarConta } from '@/assinatura/falso';
import {
  apagarVaga,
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
  ultimaGeracao,
  type LinhaDoMapaGravada,
} from '@/db';
import { db, fecharDb } from '@/db/client';
import { geracoes, requisitos, sessoes } from '@/db/schema';
import { STACK_LABEL } from '@/geracao/checagens';
import { ErroDoCaminho } from '@/llm/caminho';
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
const { conversarSobreAVaga, enviarCabecalhoDaVaga, gerarParaAVaga, tentarDeNovoNaVaga } = await import('../acoes');
const { GET: rotaDoPdf } = await import('../vagas/[id]/pdf/route');
const { VersoesProntas } = await import('./versoes');
const paginaDaVaga = await import('../vagas/[id]/page');

const semBanco = !inject('bancoDisponivel');
afterAll(fecharDb);
beforeEach(() => {
  navegador.clear();
  gerarCurriculo.mockClear();
});
afterEach(() => vi.unstubAllEnvs());

const ROSTO = '/clio/clio-rosto.webp';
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

/** Where `redirect()` sends: Next reads the digest of what it throws. */
const paraOnde = async (acao: Promise<unknown>) =>
  ((await acao.then(() => null, (e: unknown) => e)) as { digest?: string } | null)?.digest?.split(';')[2];
const pedirPdf = (id: string, busca: string) =>
  rotaDoPdf(new Request(`http://localhost/casa/vagas/${id}/pdf${busca}`), { params: Promise.resolve({ id }) });

/** Buttons and links by what they say. */
const controle = (trecho: string, nome: string) => new RegExp(`<(?:a|button) [^>]*>${nome}</(?:a|button)>`).exec(trecho)?.[0];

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

/** Another confirmed Vaga of the same person. */
async function outraVaga(p: Pessoa) {
  const criada = await criarVaga(p.id, { texto: 'Faro Inventado is hiring.', empresa: 'Faro Inventado', cargo: 'Data Engineer', link: null });
  if (criada.tipo !== 'criada') throw new Error(criada.tipo);
  const vaga = criada.vaga.id;
  await gravarLeitura(vaga, { empresa: null, cargo: null, senioridade: null, lingua: 'en', requisitos: [], rascunhos: [] });
  await confirmarVaga(p.id, vaga, { empresa: 'Faro Inventado', cargo: 'Data Engineer', respostas: new Map() });
  return vaga;
}

/** A ready version of the general résumé. */
async function versaoGeral(p: Pessoa) {
  const { id } = (await criarGeracao(p.id))!;
  const selectionId = await gravarTentativa(p.id, id, { json: sample, tentativa: 1, violacoes: {}, aprovada: true, pdf: Buffer.from('%PDF-geral'), medida: {} });
  await entregarSelection(p.id, id, { selectionId, revisar: false, evento: {} });
}

async function falhada(p: Pessoa, erro = 'falhou') {
  await db().update(geracoes).set({ erro }).where(eq(geracoes.id, await versao(p, { entregue: false })));
}

const versoesDe = async (p: Pessoa) =>
  (await db().select({ versao: geracoes.versao }).from(geracoes).where(eq(geracoes.vagaId, p.vaga)).orderBy(geracoes.versao)).map((g) => g.versao);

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
  it('is in the frame, with the way back, the role and the company above two tabs', async () => {
    const p = await pessoa();
    expect(await html(await pagina(p.vaga))).toContain('clio-app');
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
    const semTopo = await pessoa({ topo: false });
    const telas = [await abrir(semTopo.vaga)];
    const noLimite = await pessoa();
    for (let i = 0; i < 3; i++) await versao(noLimite);
    telas.push(await abrir(noLimite.vaga));
    const p = await pessoa();
    telas.push(await abrir(p.vaga));
    await versao(p, { mapa: () => NAO_COBERTO });
    telas.push(await abrir(p.vaga));
    await falhada(p);
    telas.push(await abrir(p.vaga));
    await db().update(geracoes).set({ erro: null }).where(eq(geracoes.vagaId, p.vaga));
    telas.push(await abrir(p.vaga));
    for (const tela of telas) expect(tela).not.toMatch(/\bATS\b|applicant tracking/i);
  });

  it('what was saved is said above the tabs, with the next step open: before a résumé, its tab', async () => {
    const p = await pessoa();
    const tela = await abrir(p.vaga, { salvo: '1' });
    expect(tela.slice(0, tela.indexOf('role="tablist"'))).toMatch(/<p [^>]*role="status"[^>]*>Salvo\.<\/p>/);
    expect(paineis(tela)).toMatchObject({ aberta: 'curriculo', escondidos: 1 });
    expect(texto(paineis(tela).curriculo)).toContain('Gerar agora');
    expect(await abrir(p.vaga)).not.toContain('Salvo.');
  });

  it('with a résumé ready, saving keeps open the tab where it was marked, which has the conversation', async () => {
    const p = await pessoa();
    await versao(p);
    await jaUsei(p, 'Kafka');
    const tela = await abrir(p.vaga, { salvo: '1' });
    expect(paineis(tela)).toMatchObject({ aberta: 'pede', escondidos: 1 });
    expect(texto(paineis(tela).pede)).toContain('Conversar sobre esta vaga');
  });

  it('until there is a résumé, the conversation is the main button of either tab; after it, the PDF is', async () => {
    const p = await pessoa({ topo: false });
    await jaUsei(p, 'Kafka');
    const semTopo = paineis(await abrir(p.vaga));
    for (const painel of [semTopo.curriculo, semTopo.pede]) expect(controle(painel, 'Conversar sobre esta vaga')).toContain('c-primario');
    expect(controle(semTopo.curriculo, 'Gerar agora')).not.toContain('c-primario');

    const q = await pessoa();
    await jaUsei(q, 'Kafka');
    await versao(q);
    const pronta = paineis(await abrir(q.vaga));
    expect(controle(pronta.curriculo, 'Baixar o PDF')).toContain('c-primario');
    expect(controle(pronta.pede, 'Conversar sobre esta vaga')).not.toContain('c-primario');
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
    expect(sem).toContain(
      'Não coberto quer dizer que nenhuma linha deste currículo mostra isso, e eu não invento. Se você já fez, me conte na conversa e gere de novo.',
    );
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
    expect(antes).toContain('A vaga pede 2 coisas. 1 já está no que você me contou. O que já está coberto Go');
    await versao(p);
    expect(texto(paineis(await abrir(p.vaga)).pede)).toContain('A vaga pede 2 coisas.');
  });

  it('with one thing asked, says it in the singular', async () => {
    const p = await pessoa({ pede: ['Go'] });
    expect(texto(paineis(await abrir(p.vaga)).pede)).toContain('A vaga pede 1 coisa, e tudo já está no que você me contou.');
  });

  it('says it in English too', async () => {
    const p = await pessoa();
    await versao(p, { mapa: () => NAO_COBERTO });
    emIngles();
    const semPergunta = texto(paineis(await abrir(p.vaga)).pede);
    expect(semPergunta).toContain(
      'Kafka Not covered Go Not covered Not covered means no line in this résumé shows it, and I don’t make things up.',
    );
    expect(semPergunta).toContain('tell me in the interview and generate it again.');
    await jaUsei(p, 'Kafka');
    expect(texto(paineis(await abrir(p.vaga)).pede)).toContain('tell me in this job’s interview.');
  });
});

describe.skipIf(semBanco)('its résumé, before the first version', () => {
  it('asks for the top first, and keeps what was typed after an error', async () => {
    const p = await pessoa({ topo: false });
    const { curriculo } = paineis(await abrir(p.vaga));
    expect(texto(curriculo)).toMatch(/O currículo para esta vaga Antes do primeiro currículo, falta o topo dele: .* Cidade e país Gerar agora$/);
    expect(curriculo).toContain('class="c-campo"');

    const form = new FormData();
    const campos = { nome: 'Ada Nova', email: 'ada@example.com', linkedin: 'linkedin.com/in/ada', github: '', local: 'Recife' };
    for (const [k, v] of Object.entries(campos)) form.set(k, v);
    const vazio = { erro: null, valores: {} };
    expect(await enviarCabecalhoDaVaga(p.id, p.vaga, vazio, form)).toEqual({ erro: 'local', valores: campos });
    expect(await versoesDe(p)).toEqual([]);
    form.set('local', 'Recife, Brazil');
    expect(await paraOnde(enviarCabecalhoDaVaga(p.id, p.vaga, vazio, form))).toBe(`/casa/vagas/${p.vaga}`);
    expect(await versoesDe(p)).toEqual([1]);
  });

  it('has "Gerar agora", which, with a question open, comes after the conversation and is not the main button', async () => {
    const p = await pessoa();
    const sem = paineis(await abrir(p.vaga)).curriculo;
    expect(controle(sem, 'Gerar agora')).toContain('c-primario');
    expect(texto(sem)).not.toContain('Conversar sobre esta vaga');

    await jaUsei(p, 'Kafka');
    const com = paineis(await abrir(p.vaga)).curriculo;
    expect(texto(com)).toMatch(/1 pergunta em aberto .* Conversar sobre esta vaga .* Gerar agora$/);
    expect(controle(com, 'Conversar sobre esta vaga')).toContain('c-primario');
    expect(controle(com, 'Gerar agora')).not.toContain('c-primario');
  });
});

describe.skipIf(semBanco)('its résumé, with a version ready', () => {
  it('has the PDF to download and to open, and on the page itself', async () => {
    const p = await pessoa();
    await versao(p);
    const { curriculo } = paineis(await abrir(p.vaga));
    const pdf = `/casa/vagas/${p.vaga}/pdf\\?v=1`;
    expect(curriculo).toMatch(new RegExp(`<a (?=[^>]*href="${pdf}&amp;baixar=1")(?=[^>]*download="resume\\.pdf")[^>]*>Baixar o PDF</a>`));
    expect(curriculo).toMatch(new RegExp(`<a (?=[^>]*href="${pdf}")(?=[^>]*target="_blank")[^>]*>Abrir o PDF</a>`));
    expect(curriculo).toMatch(new RegExp(`<object (?=[^>]*data="${pdf}")(?=[^>]*type="application/pdf")[^>]*aria-label="O currículo para esta vaga, em PDF"`));
    expect(texto(curriculo)).toMatch(/^Baixar o PDF Abrir o PDF Versão 1 de 3/);
  });

  it('the PDF is on the page only on a computer: a phone, or any touch screen, has the buttons', () => {
    const css = readFileSync(path.join(__dirname, 'vagas.css'), 'utf8');
    const regras = [...css.matchAll(/\.clio-vaga-pdf \{([^}]*)\}/g)].map((m) => [m[1].includes('display: none'), m.index]);
    const computador = css.indexOf('@media (min-width: 900px)');
    const toque = css.indexOf('@media (pointer: coarse)');
    // Hidden, then shown on a wide screen, then hidden again on a touch one, in this order.
    expect(regras.map(([some]) => some)).toEqual([true, false, true]);
    expect(regras[1][1]).toBeGreaterThan(computador);
    expect(toque).toBeGreaterThan(regras[1][1] as number);
    expect(regras[2][1]).toBeGreaterThan(toque);
  });

  it('leads to the same PDF as ever, byte by byte, and only the download is counted', async () => {
    const p = await pessoa();
    await versao(p);
    const antes = await retrato(p.id);
    const aberto = await pedirPdf(p.vaga, '?v=1');
    expect(await retrato(p.id)).toEqual(antes);
    const baixado = await pedirPdf(p.vaga, '?v=1&baixar=1');
    expect(await retrato(p.id)).not.toEqual(antes);
    for (const r of [aberto, baixado]) {
      expect(r.headers.get('Content-Type')).toBe('application/pdf');
      expect(Buffer.from(await r.arrayBuffer())).toEqual(Buffer.from('%PDF-fake 1'));
    }
    expect(aberto.headers.get('Content-Disposition')).toBe('inline; filename="lumen-inventada--ada-fixture-backend-engineer.pdf"');
    expect(baixado.headers.get('Content-Disposition')).toBe('attachment; filename="lumen-inventada--ada-fixture-backend-engineer.pdf"');
  });

  it('says how many times it can still be generated, and lists the older versions, newest first', async () => {
    const p = await pessoa();
    await versao(p);
    const um = texto(paineis(await abrir(p.vaga)).curriculo);
    expect(um).toContain('Gerar de novo Dá para gerar mais 2 vezes para esta vaga.');
    expect(um).not.toContain('Versões anteriores');

    await versao(p);
    const dois = paineis(await abrir(p.vaga)).curriculo;
    expect(texto(dois)).toContain('Versão 2 de 3');
    expect(texto(dois)).toContain('Dá para gerar mais uma vez para esta vaga.');
    expect(texto(dois)).toMatch(/Versões anteriores Versão 1, de \d+ de \p{L}+ \(PDF\)$/u);

    await versao(p);
    const tres = paineis(await abrir(p.vaga)).curriculo;
    const anteriores = tres.slice(tres.indexOf('Versões anteriores'));
    expect([...anteriores.matchAll(/href="\/casa\/vagas\/[^"]+\/pdf\?v=(\d)"/g)].map((m) => m[1])).toEqual(['2', '1']);
  });

  it('at the limit of 3, has the way to Daniel instead, and a request by hand starts nothing', async () => {
    const p = await pessoa();
    for (let i = 0; i < 3; i++) await versao(p);
    const { curriculo } = paineis(await abrir(p.vaga));
    expect(curriculo).toContain(
      '<p>Você já gerou 3 currículos para esta vaga, o limite deste teste. Se precisar de outro, chame o Daniel no WhatsApp.</p>',
    );
    expect(controle(curriculo, 'Chamar o Daniel no WhatsApp')).toMatch(/href="(https:\/\/wa\.me|mailto:)/);
    expect(texto(curriculo)).not.toContain('Gerar de novo');
    expect(await paraOnde(gerarParaAVaga(p.id, p.vaga))).toBe(`/casa/vagas/${p.vaga}`);
    expect(await versoesDe(p)).toEqual([1, 2, 3]);
    expect(gerarCurriculo).not.toHaveBeenCalled();
  });

  it('"Gerar de novo", pressed twice, starts one version', async () => {
    const p = await pessoa();
    await versao(p);
    for (let i = 0; i < 2; i++) expect(await paraOnde(gerarParaAVaga(p.id, p.vaga))).toBe(`/casa/vagas/${p.vaga}`);
    expect(await versoesDe(p)).toEqual([1, 2]);
    expect(gerarCurriculo).toHaveBeenCalledTimes(1);
  });

  it('is in English too', async () => {
    const p = await pessoa();
    await versao(p);
    await versao(p);
    emIngles();
    const { curriculo } = paineis(await abrir(p.vaga));
    expect(texto(curriculo)).toMatch(
      /^Download the PDF Open the PDF Version 2 of 3 .* Generate again You can generate it one more time for this job\. Previous versions Version 1, from \p{L}+ \d+ \(PDF\)$/u,
    );
    expect(curriculo).toContain('aria-label="The résumé for this job, as a PDF"');
    await versao(p);
    expect(texto(paineis(await abrir(p.vaga)).curriculo)).toContain(
      'You’ve already generated 3 résumés for this job, the limit for this test. If you need another one, message Daniel on WhatsApp. Message Daniel on WhatsApp',
    );
  });
});

/** The part with what was ready before, or undefined. */
const prontasAntes = (tela: string) => /<section (?=[^>]*aria-labelledby="prontas-antes")[\s\S]*?<\/section>/.exec(tela)?.[0];
/** Every PDF a page leads to, in order. */
const pdfsDe = (trecho: string) => [...trecho.matchAll(/href="([^"]*\/pdf\?v=[^"]*)"/g)].map((m) => m[1].replace('&amp;', '&'));

describe.skipIf(semBanco)('while its résumé is being written', () => {
  it('keeps the ones already ready in sight after the waiting card, with nothing that starts another', async () => {
    const p = await pessoa();
    await versao(p);
    await versao(p);
    await versao(p, { entregue: false });
    const tela = await abrir(p.vaga);
    const antes = prontasAntes(tela)!;
    expect(tela.indexOf('role="status"')).toBeLessThan(tela.indexOf(antes));
    expect(texto(antes)).toMatch(
      /^Versões anteriores O que está aqui ficou pronto antes e não inclui a versão nova\. Versão 2, de \d+ de \p{L}+ \(PDF\) Baixar o PDF Abrir o PDF Versão 1, de /u,
    );
    const pdf = `/casa/vagas/${p.vaga}/pdf?v=`;
    expect(pdfsDe(antes)).toEqual([`${pdf}2&baixar=1`, `${pdf}2`, `${pdf}1`]);
    // The page is read every few seconds: no PDF is loaded in it.
    expect(tela).not.toMatch(/<form|<button|<object/);

    emIngles();
    expect(texto(prontasAntes(await abrir(p.vaga))!)).toMatch(/^Previous versions What’s here was ready before and .* Download the PDF Open the PDF Version 1, from /);
  });

  it("has Clio's face, the stage, the role and the way back, and nothing to press", async () => {
    const p = await pessoa();
    const id = await versao(p, { entregue: false });
    await db().update(geracoes).set({ etapa: 'mapa' }).where(eq(geracoes.id, id));
    const inteira = await html(await pagina(p.vaga));
    expect(inteira).toContain('clio-app');
    const tela = await abrir(p.vaga);
    expect(tela).toContain(ROSTO);
    expect(tela).toMatch(/<p role="status">Ligando cada pedido da vaga/);
    expect(texto(tela)).toMatch(/^Todas as vagas Backend Engineer Lumen Inventada O currículo para esta vaga Ligando cada .*… Leva um ou dois minutos\./);
    expect(tela).not.toMatch(/<form|<button/);
    // As wide as the screen it turns into.
    for (const largura of [tela, await abrir((await pessoa()).vaga)]) expect(largura).toMatch(/^<main[^>]*><div class="clio-vaga-tela">/);
    navegador.set(COOKIE_CONTA, p.acesso);

    emIngles();
    expect(texto(await abrir(p.vaga))).toMatch(/^All jobs Backend Engineer Lumen Inventada The résumé for this job Matching each thing/);
  });
});

describe.skipIf(semBanco)('its PDFs ready before', () => {
  it('are not there, while one is written or after it failed, when none is ready', async () => {
    const p = await pessoa();
    const id = await versao(p, { entregue: false });
    for (const erro of [null, 'falhou']) {
      await db().update(geracoes).set({ erro }).where(eq(geracoes.id, id));
      const tela = await abrir(p.vaga);
      expect(pdfsDe(tela)).toEqual([]);
      expect(tela).not.toMatch(/Versões anteriores|prontas-antes/);
    }
  });

  it("are only this Vaga's: not the general résumé's, another Vaga's or another account's", async () => {
    const outra = await pessoa();
    for (let i = 0; i < 2; i++) await versao(outra);
    const p = await pessoa();
    const segunda = await outraVaga(p);
    for (let i = 0; i < 2; i++) await versao({ ...p, vaga: segunda });
    for (let i = 0; i < 2; i++) await versaoGeral(p);
    await versao(p);
    const id = await versao(p, { entregue: false });
    const pdf = `/casa/vagas/${p.vaga}/pdf?v=1`;
    for (const erro of [null, 'falhou']) {
      await db().update(geracoes).set({ erro }).where(eq(geracoes.id, id));
      expect(pdfsDe(await abrir(p.vaga))).toEqual([`${pdf}&baixar=1`, pdf]);
    }

    // Nor does the general résumé have a Vaga's.
    await criarGeracao(p.id);
    const geral = await html(await VersoesProntas({ geracao: (await ultimaGeracao(p.id))! }));
    expect(pdfsDe(geral)).toEqual(['/casa/pdf?v=2&baixar=1', '/casa/pdf?v=2', '/casa/pdf?v=1']);
  });
});

describe.skipIf(semBanco)('after its résumé failed', () => {
  it("keeps the ones already ready in sight after the error, in its tab, without Clio's face", async () => {
    const p = await pessoa();
    await versao(p);
    await versao(p);
    await falhada(p);
    const tela = await abrir(p.vaga);
    const { curriculo, pede, aberta } = paineis(tela);
    expect(aberta).toBe('curriculo');
    const antes = prontasAntes(curriculo)!;
    expect(curriculo.indexOf('Tentar de novo')).toBeLessThan(curriculo.indexOf(antes));
    expect(texto(antes)).toMatch(/não inclui a versão nova\. Versão 2, de .* Baixar o PDF Abrir o PDF Versão 1, de /);
    const pdf = `/casa/vagas/${p.vaga}/pdf?v=`;
    expect(pdfsDe(antes)).toEqual([`${pdf}2&baixar=1`, `${pdf}2`, `${pdf}1`]);
    expect(prontasAntes(pede)).toBeUndefined();
    expect(tela).not.toContain(ROSTO);

    emIngles();
    expect(texto(prontasAntes(await abrir(p.vaga))!)).toMatch(/doesn’t include the new version\. Version 2, from .* Download the PDF Open the PDF Version 1, from /);
  });

  it("says so without Clio's face, and what can be changed or answered is still there", async () => {
    const p = await pessoa();
    await jaUsei(p, 'Kafka');
    await falhada(p);
    const tela = await abrir(p.vaga);
    const { curriculo, pede, aberta } = paineis(tela);
    expect(aberta).toBe('curriculo');
    const alerta = /<div (?=[^>]*role="alert")[^>]*>([\s\S]*?)<\/div>/.exec(curriculo)![1];
    expect(texto(alerta)).toBe(
      'Não consegui terminar o currículo desta vaga Algo deu errado do meu lado, não do seu. Tudo o que você me contou está guardado.',
    );
    expect(controle(curriculo, 'Tentar de novo')).toContain('class="c-botao"');
    expect(tela).not.toContain(ROSTO);
    expect(texto(pede)).toMatch(/Conversar sobre esta vaga .* Salvar$/);

    emIngles();
    expect(texto(paineis(await abrir(p.vaga)).curriculo)).toMatch(/I couldn’t finish this job’s résumé Something went wrong on my side, .* Try again/);
  });

  it('through a subscription, says which and where to fix it, in the language of the screen', async () => {
    const p = await pessoa();
    await falhada(p, new ErroDoCaminho('assinatura_claude', new Error('x')).message);
    expect(texto(await abrir(p.vaga))).toContain('Falhou pela assinatura do Claude. Confira se ela continua logada em Configuração');
    emIngles();
    expect(texto(await abrir(p.vaga))).toContain('It failed through the Claude subscription. Check that it’s still signed in under Settings');
  });

  it('"Tentar de novo", pressed twice, runs the same version once', async () => {
    const p = await pessoa();
    await falhada(p);
    for (let i = 0; i < 2; i++) expect(await paraOnde(tentarDeNovoNaVaga(p.id, p.vaga))).toBe(`/casa/vagas/${p.vaga}`);
    expect(await versoesDe(p)).toEqual([1]);
    expect(gerarCurriculo).toHaveBeenCalledTimes(1);
  });
});

describe.skipIf(semBanco)('opening or reloading a Vaga', () => {
  it.each<[string, (p: Pessoa) => Promise<unknown>]>([
    ['with no version', async () => {}],
    ['with a question open', (p) => jaUsei(p, 'Kafka')],
    ['after a failure', (p) => falhada(p)],
    ['with a version ready', (p) => versao(p, { mapa: () => NAO_COBERTO })],
    ['after a failure that came after a version', async (p) => {
      await versao(p);
      await falhada(p);
    }],
  ])('%s, starts no generation and writes nothing', async (_estado, preparar) => {
    const p = await pessoa();
    await preparar(p);
    const antes = await retrato(p.id);
    expect(Object.keys(antes)).toEqual(expect.arrayContaining(['eventos', 'geracoes', 'chamadas_llm', 'mensagens', 'plano', 'vagas', 'requisitos']));
    await abrir(p.vaga);
    await abrir(p.vaga, { salvo: '1' });
    expect(await retrato(p.id)).toEqual(antes);
    expect(gerarCurriculo).not.toHaveBeenCalled();
  });

  it('with no header, starts no generation and writes nothing', async () => {
    const p = await pessoa({ topo: false });
    const antes = await retrato(p.id);
    await abrir(p.vaga);
    await abrir(p.vaga);
    expect(await retrato(p.id)).toEqual(antes);
    expect(gerarCurriculo).not.toHaveBeenCalled();
  });

  it('with a version the server lost, resumes that one, once, and creates no other', async () => {
    const p = await pessoa();
    const geracaoId = await versao(p, { entregue: false });
    for (let i = 0; i < 3; i++) await abrir(p.vaga);
    await Promise.all([abrir(p.vaga), abrir(p.vaga)]);
    expect(gerarCurriculo.mock.calls).toEqual([[p.id, geracaoId]]);
    expect(await versoesDe(p)).toEqual([1]);
  });

  it('with a version running after one that is ready, still resumes only that one, once, and writes nothing', async () => {
    const p = await pessoa();
    await versao(p);
    const geracaoId = await versao(p, { entregue: false });
    const antes = await retrato(p.id);
    for (let i = 0; i < 3; i++) expect(prontasAntes(await abrir(p.vaga))).toBeDefined();
    expect(await retrato(p.id)).toEqual(antes);
    expect(gerarCurriculo.mock.calls).toEqual([[p.id, geracaoId]]);
  });
});

describe.skipIf(semBanco)('who may', () => {
  it("another account's Vaga, an erased one and an id that is none are the same 404, the page and the PDF", async () => {
    const outra = await pessoa();
    await versao(outra);
    const minha = await pessoa();
    await versao(minha);
    const apagada = minha.vaga;
    await apagarVaga(minha.id, apagada);
    const dela = await retrato(outra.id);

    const pdfs = [];
    for (const id of [outra.vaga, apagada, randomUUID(), 'nada']) {
      await expect(pagina(id)).rejects.toMatchObject({ digest: 'NEXT_HTTP_ERROR_FALLBACK;404' });
      for (const busca of ['', '?v=1', '?v=1&baixar=1']) {
        const r = await pedirPdf(id, busca);
        pdfs.push([r.status, await r.text(), [...r.headers]]);
      }
    }
    expect(new Set(pdfs.map((r) => JSON.stringify(r)))).toEqual(new Set([JSON.stringify([404, '', []])]));
    expect(await retrato(outra.id)).toEqual(dela);

    // It is there for its own account.
    navegador.set(COOKIE_CONTA, outra.acesso);
    expect((await pedirPdf(outra.vaga, '?v=1')).status).toBe(200);
  });

  it("no action reaches another account's Vaga", async () => {
    const outra = await pessoa();
    await jaUsei(outra, 'Kafka');
    await falhada(outra);
    const dela = await retrato(outra.id);
    // From this person's own page: it is about the Vaga.
    const { id } = await pessoa();
    await paraOnde(gerarParaAVaga(id, outra.vaga));
    await paraOnde(tentarDeNovoNaVaga(id, outra.vaga));
    expect(await paraOnde(conversarSobreAVaga(id, outra.vaga))).toBe('/casa');
    expect(await retrato(outra.id)).toEqual(dela);
    expect(gerarCurriculo).not.toHaveBeenCalled();
  });
});
