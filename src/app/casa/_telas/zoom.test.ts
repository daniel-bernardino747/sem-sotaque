// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { eq, sql } from 'drizzle-orm';
import { prerender } from 'react-dom/static';
import { afterAll, afterEach, beforeEach, describe, expect, inject, it, vi } from 'vitest';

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
  registrarMetric,
  responderConsentimentoVagas,
  sessaoDaConta,
} from '@/db';
import { CORES } from '@/curriculo/zoom';
import { db, fecharDb } from '@/db/client';
import { geracoes, linhasOriginais, sessoes } from '@/db/schema';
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
// No generation ever runs here: only whether a page asked for one.
const garantirGeracao = vi.fn(async () => {});
vi.mock('@/geracao/segundo-plano', () => ({ garantirGeracao }));

const { COOKIE_CONTA } = await import('@/conta/acesso');
const { COOKIE_LINGUA } = await import('@/lingua/servidor');
const { default: PaginaDoCurriculo } = await import('../curriculo/page');
const { default: PaginaDaExperiencia } = await import('../curriculo/[experiencia]/page');
const { default: PaginaDaHistoria } = await import('../curriculo/[experiencia]/[historia]/page');

const semBanco = !inject('bancoDisponivel');
afterAll(fecharDb);
beforeEach(() => {
  navegador.clear();
  garantirGeracao.mockClear();
});
afterEach(() => vi.unstubAllEnvs());

const html = async (no: Parameters<typeof prerender>[0]) => new Response((await prerender(no)).prelude).text();
const abrirCarreira = async () => html(await PaginaDoCurriculo());
const abrirExperiencia = async (experiencia: string) => html(await PaginaDaExperiencia({ params: Promise.resolve({ experiencia }) }));
const abrirHistoria = async (experiencia: string, historia: string) =>
  html(await PaginaDaHistoria({ params: Promise.resolve({ experiencia, historia }) }));
/** What is said on a page, without its markup. */
const texto = (pagina: string) =>
  pagina.replace(/<script[\s\S]*?<\/script>|<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

/** What `redirect()` and `notFound()` throw: Next reads the digest. */
async function interrompe(pagina: Promise<unknown>): Promise<string> {
  const erro = (await pagina.then(() => null, (e: unknown) => e)) as { digest?: string } | null;
  if (erro?.digest?.startsWith('NEXT_REDIRECT')) return `redirect ${erro.digest.split(';')[2]}`;
  if (erro?.digest === 'NEXT_HTTP_ERROR_FALLBACK;404') return '404';
  throw new Error(`expected a redirect or a 404, got ${String(erro)}`);
}

const REAL = 'Banco Inventado';

/**
 * An invented person, signed in, past the interview: a job with two stories
 * (the first with a stated, an estimated and a numberless result, the second
 * with none), a confidential one, a skipped one, a degree, and a story outside
 * them all.
 */
async function pessoa({ estado = 'pronto', assina = true }: { estado?: 'interrogando' | 'pronto'; assina?: boolean } = {}) {
  const r = await entrar({ provedor: 'github', idNoProvedor: `zoom-${randomUUID()}`, email: null, nome: 'Inventada' });
  if (r.tipo !== 'entrou') throw new Error(r.tipo);
  if (assina) await assinarConta(r.conta.id);
  const { id } = (await sessaoDaConta(r.conta.id))!;
  await registrarConsentimento(id, 'v4');
  await db().update(sessoes).set({ estado }).where(eq(sessoes.id, id));
  await gravarCabecalho(id, { nome: 'Ada Teste', email: 'ada@example.com', linkedin: 'linkedin.com/in/ada', github: null, local: 'Recife, Brazil' });

  const loja = await criarAffiliation(id, { organizacao: 'Loja Inventada', cargo: 'Dev', periodoInicio: '2021-03', periodoConfirmado: true });
  const banco = await criarAffiliation(id, { organizacao: REAL, cargo: 'Dev', confidencial: true, descricaoPublica: 'Um banco digital', periodoInicio: '2019-01', periodoFim: '2021-02' });
  const agencia = await criarAffiliation(id, { organizacao: 'Agência Pulada', cargo: 'Estágio', pulado: true, periodoOriginal: '2018' });
  const curso = await criarAffiliation(id, { organizacao: 'Faculdade Inventada', cargo: 'Computação', tipo: 'graduacao', anoConclusao: 2018 });
  const fila = await criarAccomplishment(id, { affiliationId: loja.id, tipo: 'engineering', enunciado: 'A fila atrasava toda noite, e refiz o serviço em Go.' });
  const painel = await criarAccomplishment(id, { affiliationId: loja.id, tipo: 'engineering', enunciado: 'Fiz o painel de pedidos.' });
  const noBanco = await criarAccomplishment(id, { affiliationId: banco.id, tipo: 'engineering', enunciado: 'Montei o alerta de fraude.' });
  const palestra = await criarAccomplishment(id, { affiliationId: null, tipo: 'talk', enunciado: 'Dei uma palestra sobre filas.' });
  await registrarMetric(fila.id, { texto: '4h → 25min', valores: [4, 25], origem: 'afirmado' });
  await registrarMetric(fila.id, { texto: '~30 chamados por mês a menos no suporte da loja', valores: [30], origem: 'estimado', ancora: 'Quantos por semana?' });
  await registrarMetric(fila.id, { texto: 'O time adotou', valores: [], origem: 'qualitativo' });
  await db().insert(linhasOriginais).values({ sessaoId: id, texto: '- Refiz a fila de pedidos', affiliationId: loja.id, accomplishmentId: fila.id });
  navegador.set(COOKIE_CONTA, r.acesso);
  return { id, acesso: r.acesso, loja: loja.id, banco: banco.id, agencia: agencia.id, curso: curso.id, fila: fila.id, painel: painel.id, noBanco: noBanco.id, palestra: palestra.id };
}

/** An attempt of a version, with one bullet per pair, in the general résumé or a Vaga's. */
async function versao(sessaoId: string, linhas: [string, string][], { vagaId = null, entregue = true }: { vagaId?: string | null; entregue?: boolean } = {}) {
  const geracao = (await criarGeracao(sessaoId, vagaId))!;
  const json = { ...sample, sections: [{ title: 'Experience', groups: [{ entries: linhas.map(([source, text]) => ({ source, text })) }] }] };
  const selectionId = await gravarTentativa(sessaoId, geracao.id, { json, tentativa: 1, violacoes: {}, aprovada: true, pdf: Buffer.from('%PDF-fake'), medida: {} });
  if (entregue) await entregarSelection(sessaoId, geracao.id, { selectionId, revisar: false, evento: {} });
  return geracao.id;
}

async function vaga(sessaoId: string) {
  await responderConsentimentoVagas(sessaoId, true);
  const r = await criarVaga(sessaoId, { texto: 'Acme Inventada: Go.', empresa: null, cargo: null, link: null });
  if (r.tipo !== 'criada') throw new Error(r.tipo);
  await gravarLeitura(r.vaga.id, { empresa: 'Acme Inventada', cargo: 'Dev', senioridade: null, lingua: 'en', requisitos: [], rascunhos: [] });
  await confirmarVaga(sessaoId, r.vaga.id, { empresa: 'Acme Inventada', cargo: 'Dev', respostas: new Map() });
  return r.vaga.id;
}

describe.skipIf(semBanco)('the three levels', () => {
  it('the career leads to each experience, the skipped one, the education and the stories outside them', async () => {
    const p = await pessoa();
    const pagina = await abrirCarreira();
    const mapa = pagina.slice(pagina.indexOf('id="carreira"'));
    for (const id of [p.loja, p.banco, p.agencia, p.curso, 'outras']) expect(mapa).toContain(`href="/casa/curriculo/${id}"`);
    expect(mapa.indexOf(p.loja)).toBeLessThan(mapa.indexOf(p.banco));
    expect(mapa.indexOf(p.banco)).toBeLessThan(mapa.indexOf(p.agencia));
    expect(texto(mapa)).toMatch(/Loja Inventada Dev 2021–hoje · 0 bullets/);
    expect(texto(mapa)).toMatch(/Agência Pulada Estágio 2018 · pulada/);
    expect(texto(mapa)).toMatch(/Formação e cursos Faculdade Inventada Computação 2018/);
  });

  it('an experience leads to its stories and back, and each opens by its own link', async () => {
    const p = await pessoa();
    await versao(p.id, [[p.fila, 'Cut the queue from 4 hours to 25 minutes.']]);
    const pagina = await abrirExperiencia(p.loja);
    expect(pagina).toContain('href="/casa/curriculo#carreira"');
    expect(pagina).toContain(`href="/casa/curriculo/${p.loja}/${p.fila}"`);
    expect(pagina).toMatch(/<p class="clio-bullet" lang="en">Cut the queue from 4 hours to 25 minutes\.<\/p>/);
    expect(pagina.match(/Ainda sem bullet/g)).toHaveLength(1);
    expect(texto(pagina)).toContain('Ainda sem resultado');
    expect(texto(await abrirExperiencia('outras'))).toContain('Dei uma palestra sobre filas.');
    expect(texto(await abrirHistoria('outras', p.palestra))).toContain('Dei uma palestra sobre filas.');
    expect(texto(await abrirExperiencia(p.agencia))).toContain('Você pulou esta experiência. Ela ainda não tem histórias.');
    expect(texto(await abrirExperiencia(p.curso))).not.toContain('Você pulou');
  });

  it('a story has its bullet, the whole statement, its results with their origins and the original line', async () => {
    const p = await pessoa();
    await versao(p.id, [[p.fila, 'Cut the queue from 4 hours to 25 minutes.']]);
    const pagina = await abrirHistoria(p.loja, p.fila);
    expect(pagina).toContain(`href="/casa/curriculo/${p.loja}"`);
    for (const trecho of [
      'Cut the queue from 4 hours to 25 minutes.',
      'A fila atrasava toda noite, e refiz o serviço em Go.',
      '4h → 25min você afirmou',
      '~30 chamados por mês a menos no suporte da loja estimado com você',
      'O time adotou resultado sem número',
      'Refiz a fila de pedidos',
    ]) expect(texto(pagina)).toContain(trecho);

    const semNada = texto(await abrirHistoria(p.loja, p.painel));
    // Without a line, it may still have come from the résumé: it is not called new.
    expect(semNada).toContain('Nenhuma linha ligada a esta história.');
    expect(semNada).not.toContain('Novo:');
    expect(semNada).toContain('Ainda sem bullet');
    expect(semNada).toContain('Ainda sem resultado');
  });

  it('goes on in the Conversa by a plain link: no button promises a point (V6)', async () => {
    const p = await pessoa();
    for (const pagina of [await abrirExperiencia(p.agencia), await abrirHistoria(p.loja, p.fila)]) {
      const tela = /<main[\s\S]*<\/main>/.exec(pagina)![0];
      expect(tela).toMatch(/<a [^>]*href="\/casa\/conversa"[^>]*>Ir para a Conversa<\/a>/);
      expect(tela).not.toMatch(/<form|<button|Responder|Alterar|Pedir|Pode entrar/);
    }
  });

  it('only a result with a number looks like one, in the map and in the story (V13)', async () => {
    const p = await pessoa();
    for (const pagina of [await abrirExperiencia(p.loja), await abrirHistoria(p.loja, p.fila)]) {
      const mapa = pagina.replace(/<p class="clio-legenda[\s\S]*?<\/p>/, '');
      expect(mapa.match(/class="[^"]*c-afirmado/g)).toHaveLength(1);
      expect(mapa.match(/class="[^"]*c-estimado/g)).toHaveLength(1);
      expect(mapa).toMatch(/c-estimado[^>]*>~30/);
    }
  });

  it('a long result is cut at its point, and whole for a screen reader and in the story', async () => {
    const p = await pessoa();
    const inteiro = '~30 chamados por mês a menos no suporte da loja';
    const pagina = await abrirExperiencia(p.loja);
    expect(texto(pagina)).toContain('~30 chamados por mês a menos…');
    expect(pagina).toMatch(new RegExp(`<span class="clio-so-leitor"><span lang="pt-BR">${inteiro}</span>, estimado com você`));
    expect(pagina).toMatch(/<span class="clio-rotulo[^"]*"[^>]*aria-hidden="true"/);
    expect(texto(await abrirHistoria(p.loja, p.fila))).toContain(inteiro);
  });

  it('any long word of a point can end in "…", whatever it starts with or has in it, and a number never does', async () => {
    const p = await pessoa();
    for (const t of ['Deploy (automatizado)', 'pós-processamento', 'R$900.000 ao ano']) {
      await registrarMetric(p.painel, { texto: t, valores: [], origem: 'qualitativo' });
    }
    const pagina = await abrirExperiencia(p.loja);
    for (const longa of ['(automatizado)', 'pós-processamento']) expect(pagina).toContain(`<span class="clio-longa">${longa}</span>`);
    expect(pagina).not.toContain('<span class="clio-longa">R$900.000</span>');
  });

  it('shows up to 4 points on a phone and 8 on a computer, with a "+N" for each, and all of them in the story', async () => {
    const p = await pessoa();
    for (let i = 1; i <= 9; i++) await registrarMetric(p.painel, { texto: `${i} telas`, valores: [i], origem: 'afirmado' });
    const pagina = await abrirExperiencia(p.loja);
    const linha = pagina.slice(pagina.indexOf(`/${p.painel}"`));
    const pontos = [...linha.matchAll(/<li class="(clio-estacao[^"]*)"/g)].map((m) => m[1]);
    const noCelular = pontos.filter((c) => !c.includes('clio-fora-cel'));
    const noComputador = pontos.filter((c) => !c.includes('clio-fora-pc'));
    expect([noCelular.length, noComputador.length]).toEqual([4, 8]);
    expect(texto(linha)).toMatch(/\+6 mais .*\+2 mais/);
    const historia = texto(await abrirHistoria(p.loja, p.painel));
    for (let i = 1; i <= 9; i++) expect(historia).toContain(`${i} telas você afirmou`);
  });
});

describe.skipIf(semBanco)('the bullet comes from the newest version of the general résumé that is ready', () => {
  it('never from one still running or failed', async () => {
    const p = await pessoa();
    const primeira = await versao(p.id, [[p.fila, 'Running line.']], { entregue: false });
    expect(texto(await abrirHistoria(p.loja, p.fila))).toContain('Ainda sem bullet');
    await db().update(geracoes).set({ erro: 'falhou' }).where(eq(geracoes.id, primeira));
    expect(texto(await abrirHistoria(p.loja, p.fila))).toContain('Ainda sem bullet');

    await versao(p.id, [[p.fila, 'Ready line.']]);
    await versao(p.id, [[p.fila, 'Running again.']], { entregue: false });
    const pagina = texto(await abrirHistoria(p.loja, p.fila));
    expect(pagina).toContain('Ready line.');
    expect(pagina).not.toContain('Running again.');
  });

  it("never a Vaga's", async () => {
    const p = await pessoa();
    await versao(p.id, [[p.fila, 'Line for the job.']], { vagaId: await vaga(p.id) });
    expect(texto(await abrirHistoria(p.loja, p.fila))).toContain('Ainda sem bullet');
    expect(texto(await abrirExperiencia(p.loja))).not.toContain('Line for the job.');
  });

  it('nor an old one, for a story that left the newest', async () => {
    const p = await pessoa();
    await versao(p.id, [[p.fila, 'Old line.']]);
    await versao(p.id, [[p.painel, 'Built the dashboard.']]);
    expect(texto(await abrirHistoria(p.loja, p.fila))).toContain('Ainda sem bullet');
    expect(texto(await abrirExperiencia(p.loja))).not.toContain('Old line.');
    expect(texto(await abrirHistoria(p.loja, p.painel))).toContain('Built the dashboard.');
  });
});

describe.skipIf(semBanco)('who sees it', () => {
  it("another account's ids, ones that do not exist and ones that are not ids are the same 404", async () => {
    const outra = await pessoa();
    const p = await pessoa();
    for (const id of [outra.loja, randomUUID(), 'nada', '__proto__']) {
      expect(await interrompe(abrirExperiencia(id)), id).toBe('404');
      expect(await interrompe(abrirHistoria(id, outra.fila)), id).toBe('404');
      expect(await interrompe(abrirHistoria(id, p.fila)), id).toBe('404');
    }
    for (const id of [outra.fila, randomUUID(), 'nada']) expect(await interrompe(abrirHistoria(p.loja, id)), id).toBe('404');
    // Its own story, but of another experience.
    expect(await interrompe(abrirHistoria(p.banco, p.fila))).toBe('404');
    expect(await interrompe(abrirHistoria('outras', p.fila))).toBe('404');
  });

  it('signed out, without a subscription or before the end of the interview, every level leads away', async () => {
    const semAssinatura = await pessoa({ assina: false });
    const abrirTudo = (p: { loja: string; fila: string }) => [
      abrirCarreira,
      () => abrirExperiencia(p.loja),
      () => abrirHistoria(p.loja, p.fila),
    ];
    for (const abrir of abrirTudo(semAssinatura)) expect(await interrompe(abrir())).toBe('redirect /casa');
    const conversando = await pessoa({ estado: 'interrogando' });
    for (const abrir of abrirTudo(conversando)) expect(await interrompe(abrir())).toBe('redirect /casa');
    navegador.clear();
    for (const abrir of abrirTudo(conversando)) expect(await interrompe(abrir())).toBe('redirect /entrar');
  });

  it("a confidential company's real name is in no level", async () => {
    const p = await pessoa();
    const paginas = [await abrirCarreira(), await abrirExperiencia(p.banco), await abrirHistoria(p.banco, p.noBanco)];
    for (const pagina of paginas) {
      expect(pagina).toContain('Um banco digital');
      expect(pagina).not.toContain(REAL);
    }
  });
});

describe.skipIf(semBanco)('opening a level', () => {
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

  it('writes nothing, and starts no generation', async () => {
    const p = await pessoa();
    await versao(p.id, [[p.fila, 'Ready line.']]);
    const antes = await retrato(p.id);
    expect(Object.keys(antes)).toEqual(expect.arrayContaining(['eventos', 'mensagens', 'geracoes', 'chamadas_llm', 'accomplishments']));
    await abrirCarreira();
    await abrirExperiencia(p.loja);
    await abrirHistoria(p.loja, p.fila);
    expect(await retrato(p.id)).toEqual(antes);
    expect(garantirGeracao).not.toHaveBeenCalled();
  });

  it('with a version running, only the page that already did resumes it, and the map is there', async () => {
    const p = await pessoa();
    await versao(p.id, [[p.fila, 'Running line.']], { entregue: false });
    await abrirExperiencia(p.loja);
    await abrirHistoria(p.loja, p.fila);
    expect(garantirGeracao).not.toHaveBeenCalled();
    const pagina = await abrirCarreira();
    expect(garantirGeracao).toHaveBeenCalledTimes(1);
    expect(pagina).toContain('Escrevendo seu currículo');
    expect(pagina).toContain(`href="/casa/curriculo/${p.loja}"`);
  });
});

describe.skipIf(semBanco)('the rest of the page, until #32', () => {
  it('before the first version, still asks for the header', async () => {
    const p = await pessoa();
    const pagina = await abrirCarreira();
    expect(texto(pagina)).toContain('Falta só o topo do currículo');
    expect(pagina).toContain('Gerar meu currículo');
    expect(pagina).toContain(`href="/casa/curriculo/${p.loja}"`);
  });

  it('after a failure, still offers to try again', async () => {
    const p = await pessoa();
    const id = await versao(p.id, [[p.fila, 'x']], { entregue: false });
    await db().update(geracoes).set({ erro: 'falhou' }).where(eq(geracoes.id, id));
    expect(texto(await abrirCarreira())).toMatch(/Não consegui terminar seu currículo.*Tentar de novo/);
  });

  it('with a version ready, still has the PDF, the header, the old versions, "Gerar de novo" and the end', async () => {
    const p = await pessoa();
    await versao(p.id, [[p.fila, 'First line.']]);
    await versao(p.id, [[p.fila, 'Second line.']]);
    const pagina = await abrirCarreira();
    for (const parte of [
      '/casa/pdf?v=2&amp;baixar=1', '/casa/pdf?v=1', 'Mudar o topo do currículo', 'Gerar de novo', 'Versões anteriores',
      'Antes e depois', 'Antes de ir', 'Indicar', 'depoimento_pode_usar',
    ]) expect(pagina).toContain(parte);
    expect(pagina).not.toContain('Você me contou coisas novas');
    // The PDF is above the map, and the rest is below it (V11).
    const ordem = ['baixar=1', 'id="carreira"', 'Versões anteriores', 'id="fim"'].map((x) => pagina.indexOf(x));
    expect(ordem).toEqual([...ordem].sort((a, b) => a - b));
  });

  it('after the Corpus changes, still says so and offers "Gerar de novo" above the map', async () => {
    const p = await pessoa();
    await versao(p.id, [[p.fila, 'First line.']]);
    await registrarMetric(p.painel, { texto: '3 telas', valores: [3], origem: 'afirmado' });
    const pagina = await abrirCarreira();
    const antesDoMapa = texto(pagina.slice(0, pagina.indexOf('id="carreira"')));
    expect(antesDoMapa).toMatch(/Você me contou coisas novas depois deste currículo\. Gerar de novo/);
  });

  it('says it is in Portuguese, even with the app in English', async () => {
    vi.stubEnv('INGLES', 'ligado');
    const p = await pessoa();
    navegador.set(COOKIE_LINGUA, 'en');
    await versao(p.id, [[p.fila, 'Ready line.']]);
    const pagina = await abrirCarreira();
    expect(pagina.match(/<div class="clio-antigo" lang="pt-BR">/g)).toHaveLength(2);
  });
});

describe.skipIf(semBanco)('the two languages', () => {
  it('in English, only the interface changes: what the person told stays in Portuguese, and says so', async () => {
    vi.stubEnv('INGLES', 'ligado');
    const p = await pessoa();
    navegador.set(COOKIE_LINGUA, 'en');
    await versao(p.id, [[p.fila, 'Ready line.']]);
    const carreira = await abrirCarreira();
    expect(texto(carreira)).toMatch(/Your career.*2021–today · 1 bullet .*skipped.*Education and courses/);
    expect(carreira).toMatch(/<b lang="pt-BR">Loja Inventada<\/b>/);

    const experiencia = await abrirExperiencia(p.loja);
    expect(texto(experiencia)).toMatch(/No bullet yet.*No result yet/);
    expect(experiencia).toMatch(/<h1 lang="pt-BR">Loja Inventada<\/h1>/);
    expect(experiencia).toMatch(/lang="pt-BR"[^>]*>Refiz a fila de pedidos</);

    const historia = await abrirHistoria(p.loja, p.fila);
    expect(texto(historia)).toMatch(/you stated it.*estimated with you.*result without a number/);
    expect(historia).toContain('Go to the interview');
    expect(historia).toMatch(/<p class="clio-bullet" lang="en">Ready line\.<\/p>/);
    expect(historia).toMatch(/<p class="clio-texto" lang="pt-BR">A fila atrasava/);
    expect(historia).toMatch(/<span class="c-afirmado" lang="pt-BR">4h → 25min<\/span>/);
    expect(historia).toMatch(/lang="pt-BR">Refiz a fila de pedidos</);
    for (const pagina of [experiencia, historia]) expect(texto(pagina)).not.toMatch(/Carreira|Ainda sem|você afirmou|Ir para a Conversa/);
  });

  it('with the lock off, is in Portuguese even with the cookie in English', async () => {
    vi.stubEnv('INGLES', '');
    const p = await pessoa();
    navegador.set(COOKIE_LINGUA, 'en');
    expect(texto(await abrirCarreira())).toContain('Sua carreira');
    expect(texto(await abrirHistoria(p.loja, p.painel))).toContain('Ainda sem bullet');
  });
});

describe("the map's styles", () => {
  const css = readFileSync(path.join(__dirname, 'zoom.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

  it('reach only the new frame, never an old screen', () => {
    // Each selector of a list, without what is in parentheses: a comma inside `:is()` does not part two.
    const semParenteses = (x: string): string => (/\([^()]*\)/.test(x) ? semParenteses(x.replace(/\([^()]*\)/g, '')) : x);
    const seletores = [...css.matchAll(/([^{}]+)\{/g)]
      .filter((m) => !m[1].trim().startsWith('@'))
      .flatMap((m) => semParenteses(m[1]).split(','))
      .map((s) => s.trim());
    expect(seletores.length).toBeGreaterThan(20);
    expect(seletores.filter((s) => !s.startsWith('.clio-app'))).toEqual([]);
  });

  it('never break a word of a point in two', () => {
    expect(css).not.toMatch(/hyphens: *auto|word-break: *break|overflow-wrap: *anywhere/);
    expect(/\.clio-rotulo \{([^}]*)\}/.exec(css)?.[1]).toMatch(/overflow-wrap: normal/);
  });

  it('every colour of a line reaches AA as text on white, and its number in white on it', () => {
    const cores = [...css.matchAll(/--linha-cor: *#([0-9a-f]{6})/gi)].map((m) => m[1]);
    expect(cores).toHaveLength(CORES);
    for (const hex of cores) {
      const [r, g, b] = [0, 2, 4].map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      expect(1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05), hex).toBeGreaterThanOrEqual(4.5);
    }
  });
});
