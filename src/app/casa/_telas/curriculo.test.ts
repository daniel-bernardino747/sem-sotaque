// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { randomUUID } from 'node:crypto';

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
  gravarCabecalho,
  gravarTentativa,
  registrarConsentimento,
  sessaoDaConta,
} from '@/db';
import { db, fecharDb } from '@/db/client';
import { geracoes, sessoes, type EstadoSessao } from '@/db/schema';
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
const { enviarCabecalho, tentarDeNovo } = await import('../acoes');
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
async function pessoa({ estado = 'pronto', topo = true }: { estado?: EstadoSessao; topo?: boolean } = {}) {
  const r = await entrar({ provedor: 'github', idNoProvedor: `curriculo-${randomUUID()}`, email: null, nome: 'Inventada' });
  if (r.tipo !== 'entrou') throw new Error(r.tipo);
  await assinarConta(r.conta.id);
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
    expect(await enviarCabecalho(vazio, enviado({ local: 'Recife', github: 'ada' }))).toEqual({
      erro: 'local',
      valores: { nome: 'Ada Nova', email: 'ada@example.com', linkedin: 'linkedin.com/in/ada', github: 'ada', local: 'Recife' },
    });
    expect(await versoesDe(p.id)).toEqual([]);
    expect(gerarCurriculo).not.toHaveBeenCalled();
  });

  it('sent twice, starts one version', async () => {
    const p = await pessoa({ estado: 'gerando', topo: false });
    expect(await paraOnde(enviarCabecalho(vazio, enviado()))).toBe('/casa/curriculo');
    expect(await paraOnde(enviarCabecalho(vazio, enviado()))).toBe('/casa/curriculo');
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
    expect(await paraOnde(tentarDeNovo())).toBe('/casa/curriculo');
    expect(await paraOnde(tentarDeNovo())).toBe('/casa/curriculo');
    expect(await versoesDe(p.id)).toEqual([{ versao: 1 }]);
    expect(gerarCurriculo).toHaveBeenCalledTimes(1);
  });
});
