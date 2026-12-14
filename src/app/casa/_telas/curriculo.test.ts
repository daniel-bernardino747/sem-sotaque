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
  corpusDaSessao,
  criarAccomplishment,
  criarAffiliation,
  criarGeracao,
  entrar,
  entregarSelection,
  fechamentoDaSessao,
  gravarCabecalho,
  gravarTentativa,
  registrarConsentimento,
  registrarMetric,
  sessaoDaConta,
} from '@/db';
import { db, fecharDb } from '@/db/client';
import { geracoes, linhasOriginais, renders, sessoes, type EstadoSessao } from '@/db/schema';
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
const { enviarCabecalho, enviarIndicacoes, enviarOpiniao, gerarDeNovo, tentarDeNovo } = await import('../acoes');
const { GET: rotaDoPdf } = await import('../pdf/route');
const { VersoesProntas } = await import('./versoes');
const { default: PaginaDoCurriculo } = await import('../curriculo/page');
const { default: PaginaDaExperiencia } = await import('../curriculo/[experiencia]/page');
const { default: PaginaDaHistoria } = await import('../curriculo/[experiencia]/[historia]/page');

const semBanco = !inject('bancoDisponivel');
afterAll(fecharDb);
beforeEach(() => {
  navegador.clear();
  gerarCurriculo.mockClear();
});
afterEach(() => vi.unstubAllEnvs());

const html = async (no: Parameters<typeof prerender>[0]) => new Response((await prerender(no)).prelude).text();
/** The screen, without the frame around it. */
const abrir = async () => /<main[\s\S]*<\/main>/.exec(await html(await PaginaDoCurriculo()))![0];
/** What is said on a page, without its markup. */
const texto = (pagina: string) =>
  pagina.replace(/<script[\s\S]*?<\/script>|<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const emIngles = () => {
  vi.stubEnv('INGLES', 'ligado');
  navegador.set(COOKIE_LINGUA, 'en');
};

/** An invented person, signed in, past the consent, with one story. */
async function pessoa({ estado = 'pronto', topo = true, assina = true }: { estado?: EstadoSessao; topo?: boolean; assina?: boolean } = {}) {
  const r = await entrar({ provedor: 'github', idNoProvedor: `curriculo-${randomUUID()}`, email: null, nome: 'Inventada' });
  if (r.tipo !== 'entrou') throw new Error(r.tipo);
  if (assina) await assinarConta(r.conta.id);
  const { id } = (await sessaoDaConta(r.conta.id))!;
  await registrarConsentimento(id, 'v4');
  await db().update(sessoes).set({ estado }).where(eq(sessoes.id, id));
  if (topo) await gravarCabecalho(id, { nome: 'Ada Teste', email: 'ada@example.com', linkedin: 'linkedin.com/in/ada', github: null, local: 'Recife, Brazil' });
  const loja = await criarAffiliation(id, { organizacao: 'Loja Inventada', cargo: 'Dev', periodoInicio: '2021-03', periodoConfirmado: true });
  const fila = await criarAccomplishment(id, { affiliationId: loja.id, tipo: 'engineering', enunciado: 'A fila atrasava toda noite, e refiz o serviço em Go.' });
  navegador.set(COOKIE_CONTA, r.acesso);
  return { id, loja: loja.id, fila: fila.id };
}

/** A version of the general résumé: ready, or left running. */
async function versao(p: { id: string; fila: string }, { entregue = true }: { entregue?: boolean } = {}) {
  const geracao = (await criarGeracao(p.id))!;
  if (!entregue) return geracao.id;
  const json = { ...sample, sections: [{ title: 'Experience', groups: [{ entries: [{ source: p.fila, text: 'Cut the queue.' }] }] }] };
  const selectionId = await gravarTentativa(p.id, geracao.id, { json, tentativa: 1, violacoes: {}, aprovada: true, pdf: Buffer.from('%PDF-fake'), medida: {} });
  await entregarSelection(p.id, geracao.id, { selectionId, revisar: false, evento: {} });
  return geracao.id;
}

async function falhada(p: { id: string; fila: string }, erro = 'falhou') {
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

describe.skipIf(semBanco)('before the interview ends', () => {
  it.each([
    ['consentiu', 'Começar pela sua carreira'],
    ['importou', 'Continuar a conversa'],
    ['interrogando', 'Continuar a conversa'],
  ] as const)('in %s, says what is missing and leads on by a link, with no form (V6)', async (estado, seguir) => {
    await pessoa({ estado, topo: false });
    const tela = await abrir();
    expect(texto(tela)).toMatch(/Seu currículo em inglês Seu currículo ainda não saiu O seu currículo sai quando a conversa terminar\./);
    expect(tela).toMatch(new RegExp(`<a [^>]*href="/casa/conversa"[^>]*>${seguir}</a>`));
    expect(tela).not.toContain('<form');
    expect(tela).toContain('/clio/clio-rosto.webp');
  });

  it('the map is there, and its levels open', async () => {
    const p = await pessoa({ estado: 'interrogando', topo: false });
    expect(await abrir()).toContain(`href="/casa/curriculo/${p.loja}"`);
    expect(await html(await PaginaDaExperiencia({ params: Promise.resolve({ experiencia: p.loja }) }))).toContain(`/${p.fila}"`);
    expect(await html(await PaginaDaHistoria({ params: Promise.resolve({ experiencia: p.loja, historia: p.fila }) }))).toContain('A fila atrasava');
  });

  it('says it in English too', async () => {
    await pessoa({ estado: 'interrogando', topo: false });
    emIngles();
    expect(texto(await abrir())).toMatch(
      /Your résumé in English Your résumé isn’t ready yet Your résumé comes out when the interview ends\. Continue the interview/,
    );
  });
});

describe.skipIf(semBanco)('opening the page, any number of times', () => {
  it.each<[string, () => Promise<{ id: string }>]>([
    ['before the import', () => pessoa({ estado: 'consentiu', topo: false })],
    ['during the interview', () => pessoa({ estado: 'interrogando', topo: false })],
    ['without the header', () => pessoa({ estado: 'gerando', topo: false })],
    ['with the header and no version', () => pessoa({ estado: 'gerando' })],
    ['after a failure', async () => {
      const p = await pessoa({ estado: 'gerando' });
      await falhada(p);
      return p;
    }],
    ['after a failure that came after a version', async () => {
      const p = await pessoa();
      await versao(p);
      await falhada(p);
      return p;
    }],
    ['with a version ready', async () => {
      const p = await pessoa();
      await versao(p);
      return p;
    }],
  ])('%s, starts no generation and writes nothing', async (_estado, criar) => {
    const { id } = await criar();
    const antes = await retrato(id);
    expect(Object.keys(antes)).toEqual(expect.arrayContaining(['eventos', 'geracoes', 'chamadas_llm', 'cabecalhos']));
    await abrir();
    await abrir();
    expect(await retrato(id)).toEqual(antes);
    expect(gerarCurriculo).not.toHaveBeenCalled();
  });

  it('with a version the server lost, resumes that one, once, and creates no other', async () => {
    const p = await pessoa({ estado: 'gerando' });
    const geracaoId = await versao(p, { entregue: false });
    for (let i = 0; i < 3; i++) await abrir();
    expect(gerarCurriculo.mock.calls).toEqual([[p.id, geracaoId]]);
    expect(await db().select({ id: geracoes.id }).from(geracoes).where(eq(geracoes.sessaoId, p.id))).toEqual([{ id: geracaoId }]);
  });

  it('with a version running after one that is ready, still resumes only that one, once, and writes nothing', async () => {
    const p = await pessoa();
    await versao(p);
    const geracaoId = await versao(p, { entregue: false });
    const antes = await retrato(p.id);
    for (let i = 0; i < 3; i++) expect(prontasAntes(await abrir())).toBeDefined();
    expect(await retrato(p.id)).toEqual(antes);
    expect(gerarCurriculo.mock.calls).toEqual([[p.id, geracaoId]]);
  });
});

const ROSTO = '/clio/clio-rosto.webp';
/** Where `redirect()` sends: Next reads the digest of what it throws. */
const paraOnde = async (acao: Promise<unknown>) =>
  ((await acao.then(() => null, (e: unknown) => e)) as { digest?: string } | null)?.digest?.split(';')[2];
const versoesDe = (sessaoId: string) =>
  db().select({ versao: geracoes.versao }).from(geracoes).where(eq(geracoes.sessaoId, sessaoId)).orderBy(geracoes.versao);

describe.skipIf(semBanco)('the header, before the first version', () => {
  it('is asked for, above the map, and filled in with what is already saved', async () => {
    const p = await pessoa({ estado: 'gerando' });
    const tela = await abrir();
    expect(texto(tela)).toMatch(/Seu currículo em inglês Falta só o topo do currículo O que vai no cabeçalho: .* Gerar meu currículo Sua carreira/);
    expect(tela).toContain('value="Ada Teste"');
    expect(tela).toContain(`href="/casa/curriculo/${p.loja}"`);
    expect(tela).not.toMatch(/clio-antigo|class="(campo|envio|primario)"/);
  });

  it('is asked for in English too', async () => {
    await pessoa({ estado: 'gerando', topo: false });
    emIngles();
    expect(texto(await abrir())).toMatch(/Only the top of the résumé is missing .* Write my résumé/);
  });

  const enviado = (campos: Record<string, string> = {}) => {
    const form = new FormData();
    for (const [k, v] of Object.entries({ nome: 'Ada Nova', email: 'ada@example.com', linkedin: 'linkedin.com/in/ada', github: '', local: 'Recife, Brazil', ...campos })) form.set(k, v);
    return form;
  };
  const vazio = { erro: null, valores: {} };

  it('with an error, gives back all that was typed and starts nothing', async () => {
    const p = await pessoa({ estado: 'gerando', topo: false });
    expect(await enviarCabecalho(p.id, vazio, enviado({ local: 'Recife', github: 'ada' }))).toEqual({
      erro: 'local',
      valores: { nome: 'Ada Nova', email: 'ada@example.com', linkedin: 'linkedin.com/in/ada', github: 'ada', local: 'Recife' },
    });
    expect(await versoesDe(p.id)).toEqual([]);
    expect(gerarCurriculo).not.toHaveBeenCalled();
  });

  it('sent twice, starts one version', async () => {
    const p = await pessoa({ estado: 'gerando', topo: false });
    expect(await paraOnde(enviarCabecalho(p.id, vazio, enviado()))).toBe('/casa/curriculo');
    expect(await paraOnde(enviarCabecalho(p.id, vazio, enviado()))).toBe('/casa/curriculo');
    await abrir();
    expect(await versoesDe(p.id)).toEqual([{ versao: 1 }]);
    expect(gerarCurriculo).toHaveBeenCalledTimes(1);
  });
});

describe.skipIf(semBanco)('while a version is being written', () => {
  it("has Clio's face, the stage and the map, and nothing to press", async () => {
    const p = await pessoa({ estado: 'gerando' });
    const id = await versao(p, { entregue: false });
    await db().update(geracoes).set({ etapa: 'conferindo' }).where(eq(geracoes.id, id));
    const tela = await abrir();
    expect(tela).toMatch(/role="status"/);
    expect(tela).toContain(ROSTO);
    expect(texto(tela)).toMatch(/Escrevendo seu currículo Conferindo cada número com o que você me contou… Leva um ou dois minutos\./);
    expect(tela).toContain(`href="/casa/curriculo/${p.loja}"`);
    expect(tela).not.toMatch(/<form|<button|clio-antigo/);

    emIngles();
    expect(texto(await abrir())).toMatch(/Writing your résumé Checking every number against what you told me… It takes a minute or two\./);
  });
});

/** The part with what was ready before, or undefined. */
const prontasAntes = (tela: string) => /<section (?=[^>]*aria-labelledby="prontas-antes")[\s\S]*?<\/section>/.exec(tela)?.[0];
const abrirPdfs = (trecho: string) => [...trecho.matchAll(/href="\/casa\/pdf\?v=(\d+)"/g)].map((m) => m[1]);

describe.skipIf(semBanco)('while a version is written, with others ready', () => {
  it('keeps them in sight after the waiting card: the newest to download and to open, then the older ones', async () => {
    const p = await pessoa();
    for (let i = 0; i < 3; i++) await versao(p);
    await versao(p, { entregue: false });
    const tela = await abrir();
    const antes = prontasAntes(tela)!;
    expect(tela.indexOf('role="status"')).toBeLessThan(tela.indexOf(antes));
    expect(tela.indexOf(antes)).toBeLessThan(tela.indexOf('id="carreira"'));
    expect(texto(antes)).toMatch(
      /Versões anteriores O que está aqui ficou pronto antes e não inclui a versão nova\. Versão 3, de \d+ de \p{L}+ \(PDF\) Baixar o PDF Abrir o PDF Versão 2, de .* Versão 1, de /u,
    );
    expect(antes).toMatch(/<a (?=[^>]*href="\/casa\/pdf\?v=3&amp;baixar=1")(?=[^>]*download="resume\.pdf")[^>]*>Baixar o PDF<\/a>/);
    expect(abrirPdfs(antes)).toEqual(['3', '2', '1']);
    // Still nothing that starts a version, and the end waits for the new one.
    expect(tela).not.toMatch(/<form|<button|id="fim"/);

    emIngles();
    expect(texto(prontasAntes(await abrir())!)).toMatch(
      /Previous versions What’s here was ready before and doesn’t include the new version\. Version 3, from .* Download the PDF Open the PDF Version 2, from /,
    );
  });
});

describe.skipIf(semBanco)('the PDFs ready before', () => {
  it('are not there, while a version is written or after it failed, when none is ready', async () => {
    const p = await pessoa({ estado: 'gerando' });
    const id = await versao(p, { entregue: false });
    for (const erro of [null, 'falhou']) {
      await db().update(geracoes).set({ erro }).where(eq(geracoes.id, id));
      const tela = await abrir();
      expect(prontasAntes(tela)).toBeUndefined();
      expect(tela).not.toMatch(/\/casa\/pdf|Versões anteriores|prontas-antes/);
    }
  });

  it("are only this account's", async () => {
    const outra = await pessoa();
    for (let i = 0; i < 3; i++) await versao(outra);
    const p = await pessoa();
    await versao(p);
    const id = await versao(p, { entregue: false });
    for (const erro of [null, 'falhou']) {
      await db().update(geracoes).set({ erro }).where(eq(geracoes.id, id));
      expect(abrirPdfs(await abrir())).toEqual(['1']);
    }
  });

  it('never have the version being written, even if it ends while the page is read', async () => {
    const p = await pessoa();
    await versao(p);
    await versao(p);
    const secao = await html(await VersoesProntas({ geracao: { sessaoId: p.id, vagaId: null, versao: 2 } }));
    expect(abrirPdfs(secao)).toEqual(['1']);
  });
});

describe.skipIf(semBanco)('after a failure', () => {
  it("says so without Clio's face, offers to try again and keeps the map", async () => {
    const p = await pessoa({ estado: 'gerando' });
    await falhada(p);
    const tela = await abrir();
    expect(tela).toMatch(/role="alert"/);
    expect(tela).not.toContain(ROSTO);
    expect(texto(tela)).toMatch(/Não consegui terminar seu currículo Algo deu errado do meu lado, não do seu\. .* Tentar de novo/);
    expect(tela).toContain(`href="/casa/curriculo/${p.loja}"`);
    expect(tela).not.toMatch(/clio-antigo|class="(seguir|primario)"/);

    emIngles();
    expect(texto(await abrir())).toMatch(/I couldn’t finish your résumé Something went wrong on my side, not yours\. .* Try again/);
  });

  it("keeps the ready PDFs in sight after the error, without Clio's face", async () => {
    const p = await pessoa();
    await versao(p);
    await versao(p);
    await falhada(p);
    const tela = await abrir();
    const antes = prontasAntes(tela)!;
    expect(tela.indexOf('Tentar de novo')).toBeLessThan(tela.indexOf(antes));
    expect(tela.indexOf(antes)).toBeLessThan(tela.indexOf('id="carreira"'));
    expect(tela).not.toContain(ROSTO);
    expect(texto(antes)).toMatch(/não inclui a versão nova\. Versão 2, de .* Baixar o PDF Abrir o PDF Versão 1, de /);
    expect(antes).toContain('href="/casa/pdf?v=2&amp;baixar=1"');
    expect(abrirPdfs(antes)).toEqual(['2', '1']);
    expect(tela).not.toContain('id="fim"');

    emIngles();
    expect(texto(prontasAntes(await abrir())!)).toMatch(/doesn’t include the new version\. Version 2, from .* Download the PDF Open the PDF Version 1, from /);
  });

  it('through a subscription, says which and where to fix it, in the language of the screen', async () => {
    const p = await pessoa({ estado: 'gerando' });
    await falhada(p, new ErroDoCaminho('assinatura_claude', new Error('x')).message);
    expect(texto(await abrir())).toMatch(/Falhou pela assinatura do Claude\. Confira se ela continua logada em Configuração : eu não passo/);
    emIngles();
    const tela = await abrir();
    expect(texto(tela)).toMatch(/It failed through the Claude subscription\. Check that it’s still signed in under Settings : I never switch/);
    expect(tela).toContain('href="/casa/configuracao"');
  });

  it('"Tentar de novo", pressed twice, runs the same version once', async () => {
    const p = await pessoa({ estado: 'gerando' });
    await falhada(p);
    expect(await paraOnde(tentarDeNovo(p.id))).toBe('/casa/curriculo');
    expect(await paraOnde(tentarDeNovo(p.id))).toBe('/casa/curriculo');
    expect(await versoesDe(p.id)).toEqual([{ versao: 1 }]);
    expect(gerarCurriculo).toHaveBeenCalledTimes(1);
  });
});

describe.skipIf(semBanco)('with a version ready whose PDF is not found', () => {
  it('says to message Daniel, who fixes it, in either language (V15)', async () => {
    const p = await pessoa();
    const [{ selectionId }] = await db().select().from(geracoes).where(eq(geracoes.id, await versao(p)));
    await db().delete(renders).where(eq(renders.selectionId, selectionId!));
    const aviso = async () => /<p class="c-aviso c-alerta">([^<]*)<\/p>/.exec(await abrir())?.[1];
    expect(await aviso()).toBe('Não encontrei o PDF desta sessão. Chame o Daniel no WhatsApp que ele resolve.');
    emIngles();
    expect(await aviso()).toBe('I couldn’t find this session’s PDF. Message Daniel on WhatsApp and he’ll fix it.');
  });
});

const GERAR_DE_NOVO = />Gerar de novo</g;

describe.skipIf(semBanco)('with a version ready', () => {
  it('has the PDF above the map, to download and to open, on a phone and on a computer', async () => {
    const p = await pessoa();
    await versao(p);
    const tela = await abrir();
    const pdf = tela.slice(0, tela.indexOf('id="carreira"'));
    expect(pdf).toMatch(/<a (?=[^>]*href="\/casa\/pdf\?v=1&amp;baixar=1")(?=[^>]*download="resume\.pdf")[^>]*>Baixar o PDF<\/a>/);
    expect(pdf).toMatch(/<a (?=[^>]*href="\/casa\/pdf\?v=1")(?=[^>]*target="_blank")[^>]*>Abrir o PDF<\/a>/);
    // It shows the material, not the document (V11); nothing is for one width only.
    expect(tela).not.toMatch(/<object|abrir-pdf|clio-antigo/);
  });

  it('leads to the same PDF as ever, byte by byte, and only for its own account', async () => {
    const outra = await pessoa();
    await versao(outra);
    await pessoa();
    const pedir = (busca: string) => rotaDoPdf(new Request(`http://localhost/casa/pdf${busca}`));
    expect((await pedir('?v=1')).status).toBe(404);

    const p = await pessoa();
    await versao(p);
    const [aberto, baixado] = [await pedir('?v=1'), await pedir('?v=1&baixar=1')];
    for (const r of [aberto, baixado]) {
      expect(r.headers.get('Content-Type')).toBe('application/pdf');
      expect(Buffer.from(await r.arrayBuffer())).toEqual(Buffer.from('%PDF-fake'));
    }
    expect(aberto.headers.get('Content-Disposition')).toBe('inline; filename="ada-fixture-resume.pdf"');
    expect(baixado.headers.get('Content-Disposition')).toBe('attachment; filename="ada-fixture-resume.pdf"');
  });

  it('has one "Gerar de novo", beside the versions, and says it is the first one', async () => {
    const p = await pessoa();
    await versao(p);
    const tela = await abrir();
    expect(tela.match(GERAR_DE_NOVO)).toHaveLength(1);
    expect(tela.search(GERAR_DE_NOVO)).toBeGreaterThan(tela.indexOf('id="carreira"'));
    expect(texto(tela)).toMatch(/Versões anteriores Gerar de novo Esta é a primeira versão\./);
    expect(texto(tela)).not.toContain('Você me contou coisas novas');
    expect(tela).toMatch(/class="c-botao c-primario"[^>]*>Baixar o PDF/);
  });

  it('once the Corpus changes, says so above the PDF, and the one "Gerar de novo" goes there (P7)', async () => {
    const p = await pessoa();
    await versao(p);
    await registrarMetric(p.fila, { texto: '4h → 25min', valores: [4, 25], origem: 'afirmado' });
    const tela = await abrir();
    expect(tela.match(GERAR_DE_NOVO)).toHaveLength(1);
    expect(texto(tela.slice(0, tela.indexOf('baixar=1')))).toMatch(/Você me contou coisas novas depois deste currículo\. Gerar de novo/);
    // One main button at a time.
    expect(tela).toMatch(/class="c-botao"[^>]*>Baixar o PDF/);
  });

  it('lists the older versions, each with its PDF, newest first', async () => {
    const p = await pessoa();
    for (let i = 0; i < 3; i++) await versao(p);
    const tela = await abrir();
    expect([...tela.matchAll(/href="\/casa\/pdf\?v=(\d)"/g)].map((m) => m[1])).toEqual(['3', '2', '1']);
    expect(texto(tela)).toMatch(/Versão 2, de \d+ de \p{L}+ \(PDF\) Versão 1, de /u);
    expect(tela).not.toContain('Esta é a primeira versão');
  });

  it('keeps the header to be changed, filled in, with a button of its own', async () => {
    const p = await pessoa();
    await versao(p);
    const topo = /<details[\s\S]*<\/details>/.exec(await abrir())![0];
    expect(topo).toContain('Mudar o topo do currículo');
    expect(topo).toContain('value="Ada Teste"');
    expect(topo).toContain('Salvar e gerar outra versão');
  });

  it('"Gerar de novo", pressed twice, starts one version', async () => {
    const p = await pessoa();
    await versao(p);
    expect(await paraOnde(gerarDeNovo(p.id))).toBe('/casa/curriculo');
    expect(await paraOnde(gerarDeNovo(p.id))).toBe('/casa/curriculo');
    await abrir();
    expect(await versoesDe(p.id)).toEqual([{ versao: 1 }, { versao: 2 }]);
    expect(gerarCurriculo).toHaveBeenCalledTimes(1);
  });

  it('has no "before and after": the original line stays in the story', async () => {
    const p = await pessoa();
    await versao(p);
    await db().insert(linhasOriginais).values({ sessaoId: p.id, texto: '- Refiz a fila de pedidos', affiliationId: p.loja, accomplishmentId: p.fila });
    expect(await abrir()).not.toMatch(/Antes e depois|Refiz a fila|Cut the queue/);
    const historia = await html(await PaginaDaHistoria({ params: Promise.resolve({ experiencia: p.loja, historia: p.fila }) }));
    expect(historia).toContain('Refiz a fila de pedidos');
  });

  it('says it is a test, and to tell Daniel what is wrong, in either language (V15)', async () => {
    await versao(await pessoa());
    expect(await abrir()).toContain('>Versão de teste: se algo estiver errado, conte para o Daniel.</p>');
    emIngles();
    expect(await abrir()).toContain('>Test version: if anything is wrong, tell Daniel.</p>');
  });

  it('is in English too', async () => {
    const p = await pessoa();
    await versao(p);
    await versao(p);
    emIngles();
    const tela = texto(await abrir());
    expect(tela).toMatch(/Your résumé in English Download the PDF Open the PDF Test version: .* Your career/);
    expect(tela).toMatch(/Previous versions Generate again Version 1, from \p{L}+ \d+ \(PDF\)/u);
    expect(tela).not.toMatch(/Baixar|Abrir|Versão|Gerar|Mudar/);
  });
});

describe.skipIf(semBanco)('the end of the session', () => {
  const fim = (tela: string) => /<section id="fim"[\s\S]*/.exec(tela)![0];
  const CAIXA = 'Pode usar meu depoimento com meu nome para divulgar.';
  const SEM_MARCAR = 'Sem marcar, o que você escreveu fica só comigo.';
  const pronta = async () => {
    const p = await pessoa();
    await versao(p);
    return p;
  };
  const form = (campos: [string, string][]) => {
    const f = new FormData();
    for (const [k, v] of campos) f.append(k, v);
    return f;
  };
  const vazio = { erro: null, enviados: 0, valores: {} };

  it('is the last part, with its words and questions, all optional, and the box unticked', async () => {
    await pronta();
    const tela = await abrir();
    expect(tela.indexOf('id="fim"')).toBeGreaterThan(tela.indexOf('versoes-titulo'));
    for (const t of [
      'Antes de ir',
      'Tudo aqui é opcional. O seu PDF continua aí em cima, preencha você ou não.',
      'Conhece outro dev que está tentando vaga lá fora?',
      'Passe o contato, e o Daniel conta da Clio para essa pessoa, dizendo que foi você que indicou.',
      'Nome', 'WhatsApp ou LinkedIn', '+ mais uma pessoa', 'Indicar',
      'Sua opinião', 'O que achou? (opcional)', CAIXA, SEM_MARCAR, 'Algo deu errado ou ficou estranho? (opcional)', 'Enviar',
    ]) expect(texto(fim(tela))).toContain(t);
    // Nothing before or after the approved words (#70).
    expect(tela).toContain('<p>Passe o contato, e o Daniel conta da Clio para essa pessoa, dizendo que foi você que indicou.</p>');
    expect([...fim(tela).matchAll(/ name="(\w+)"/g)].map((m) => m[1])).toEqual(
      expect.arrayContaining(['nome', 'contato', 'depoimento', 'depoimento_pode_usar', 'comentario']),
    );
    expect(fim(tela)).not.toMatch(/ required| checked|class="(envio|campo|caixa|discreto|primario|bloco)"/);
  });

  it("has Clio's face only at its beginning, never by the consent (V14)", async () => {
    await pronta();
    const tela = await abrir();
    expect(tela.split(ROSTO)).toHaveLength(2);
    const cartao = /<div class="c-cartao">(?:(?!<div class="c-cartao">)[\s\S])*?clio-rosto\.webp[\s\S]*?<\/div>/.exec(fim(tela))![0];
    expect(cartao).not.toContain('<form');
  });

  it('is not there before a version is ready', async () => {
    const p = await pessoa({ estado: 'gerando' });
    expect(await abrir()).not.toContain('id="fim"');
    await falhada(p);
    expect(await abrir()).not.toContain('id="fim"');
  });

  it("in English, the testimonial's consent stays in Portuguese, and says so, until it is approved (#35)", async () => {
    await pronta();
    emIngles();
    const secao = fim(await abrir());
    expect(texto(secao)).toMatch(/Before you go .* Do you know another developer .* Refer Your opinion .* Send/);
    expect(secao).toContain('<p>Share their contact, and Daniel will tell them about Clio, saying you referred them.</p>');
    const caixa = /<label class="c-opcao" lang="pt-BR">[\s\S]*?<\/label>/.exec(secao)![0];
    expect(caixa).toContain('name="depoimento_pode_usar"');
    expect(texto(caixa).trim()).toBe(`${CAIXA} ${SEM_MARCAR}`);
    expect(texto(secao.replace(caixa, ''))).not.toMatch(/Antes de ir|Conhece|opcional|Indicar|Enviar|Sua opinião/);
  });

  it('with an error, gives back all that was typed and records nothing', async () => {
    const p = await pronta();
    const indicou = await enviarIndicacoes(p.id, vazio, form([['nome', 'Beto'], ['contato', 'x'], ['nome', 'Duda'], ['contato', '']]));
    expect(indicou).toEqual({ erro: { tipo: 'sem_contato', nome: 'Duda' }, enviados: 0, valores: { nome: ['Beto', 'Duda'], contato: ['x', ''] } });
    const longo = 'x'.repeat(4001);
    const opinou = await enviarOpiniao(p.id, vazio, form([['depoimento', longo], ['depoimento_pode_usar', 'sim'], ['comentario', 'ok']]));
    expect(opinou).toEqual({
      erro: { tipo: 'texto_longo' },
      enviados: 0,
      valores: { depoimento: [longo], depoimento_pode_usar: ['sim'], comentario: ['ok'] },
    });
    expect(await fechamentoDaSessao(p.id)).toEqual({ fechamento: null, indicacoes: 0 });
  });

  it('thanks for what was sent: more referrals may follow, and the testimonial is used only with its box', async () => {
    const p = await pronta();
    expect(await enviarIndicacoes(p.id, vazio, form([['nome', 'Beto'], ['contato', 'x']]))).toMatchObject({ erro: null, enviados: 1 });
    expect(await enviarOpiniao(p.id, vazio, form([['depoimento', 'Gostei.'], ['aceito', 'sim']]))).toMatchObject({ erro: null, enviados: 1 });
    expect((await fechamentoDaSessao(p.id)).fechamento).toMatchObject({ depoimento: 'Gostei.', depoimentoPodeUsar: false });
    const secao = fim(await abrir());
    expect(texto(secao)).toMatch(/Anotado, obrigado! Se lembrar de mais alguém, é só mandar de novo\. .*Indicar Sua opinião Recebido\. Obrigado!/);
    expect(secao).not.toContain('name="depoimento"');
  });
});

describe.skipIf(semBanco)('who may', () => {
  const vazio = { erro: null, enviados: 0, valores: {} };
  const completo = () => {
    const form = new FormData();
    const campos = { nome: 'Ada Nova', email: 'ada@example.com', linkedin: 'linkedin.com/in/ada', local: 'Recife, Brazil', contato: 'x', depoimento: 'Gostei.' };
    for (const [k, v] of Object.entries(campos)) form.set(k, v);
    return form;
  };
  /** What the page leads to, each asked for on its own. */
  const caminhos: [string, (daPagina: string) => Promise<unknown>][] = [
    ['the PDF', () => rotaDoPdf(new Request('http://localhost/casa/pdf?v=1&baixar=1'))],
    ['the header', (daPagina) => enviarCabecalho(daPagina, { erro: null, valores: {} }, completo())],
    ['"Gerar de novo"', (daPagina) => gerarDeNovo(daPagina)],
    ['"Tentar de novo"', (daPagina) => tentarDeNovo(daPagina)],
    ['the referral', (daPagina) => enviarIndicacoes(daPagina, vazio, completo())],
    ['the opinion', (daPagina) => enviarOpiniao(daPagina, vazio, completo())],
  ];

  it.each(caminhos)('%s: not signed out, nor without a subscription', async (_nome, pedir) => {
    const p = await pessoa({ assina: false });
    await versao(p);
    const antes = await retrato(p.id);
    expect(await paraOnde(pedir(p.id))).toBe('/casa');
    navegador.clear();
    expect(await paraOnde(pedir(p.id))).toBe('/entrar');
    expect(await retrato(p.id)).toEqual(antes);
    expect(gerarCurriculo).not.toHaveBeenCalled();
  });

  it('the header and "Gerar de novo" start nothing before the interview ends, though the page opens then', async () => {
    const p = await pessoa({ estado: 'interrogando' });
    const antes = await retrato(p.id);
    expect(await paraOnde(enviarCabecalho(p.id, { erro: null, valores: {} }, completo()))).toBe('/casa');
    expect(await paraOnde(gerarDeNovo(p.id))).toBe('/casa/curriculo');
    expect(await retrato(p.id)).toEqual(antes);
    expect(gerarCurriculo).not.toHaveBeenCalled();
  });
});

describe('the styles', () => {
  it('reach only the app, never the panel', () => {
    const css = readFileSync(path.join(__dirname, 'curriculo.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const seletores = [...css.matchAll(/([^{}]+)\{/g)].map((m) => m[1].trim()).filter((s) => !s.startsWith('@media'));
    expect(seletores.length).toBeGreaterThan(5);
    expect(seletores.filter((s) => !s.startsWith('.clio-app '))).toEqual([]);
  });
});
