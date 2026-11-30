// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { eq } from 'drizzle-orm';
import { prerender } from 'react-dom/static';
import { afterAll, afterEach, beforeEach, describe, expect, inject, it, vi } from 'vitest';

import { assinarConta } from '@/assinatura/falso';
import { CONSENTIMENTO_VAGAS_VERSAO, textoDoConsentimento } from '@/conteudo/consentimento';
import {
  apagarVaga,
  confirmarVaga,
  criarVaga,
  entrar,
  gravarLeitura,
  marcarEstagioDaLeitura,
  registrarConsentimento,
  responderConsentimentoVagas,
  SEM_LIMITE_DE_VAGAS,
  sessaoDaConta,
} from '@/db';
import { VIEWPORT_CLARO } from '@/app/_visual/viewport';
import { db, fecharDb } from '@/db/client';
import * as t from '@/db/schema';

/** The browser's cookies, as `next/headers` would read them in a request. */
const navegador = new Map<string, string>();
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (nome: string) => (navegador.has(nome) ? { name: nome, value: navegador.get(nome) } : undefined),
  }),
}));
// `connection()` marks a page as per request; outside a request it throws.
vi.mock('next/server', async (original) => ({ ...(await original<object>()), connection: async () => {} }));
vi.mock('next/navigation', async (original) => ({ ...(await original<object>()), useRouter: () => ({ refresh() {} }) }));
// The model, fake: a call that never answers, so a reading that started stays running.
const chamar = vi.fn((_pedido: { etapa: string }) => new Promise<never>(() => {}));
vi.mock('@/llm/cliente', async (original) => ({ ...(await original<object>()), llm: () => ({ chamar }) }));

const { COOKIE_CONTA } = await import('@/conta/acesso');
const { COOKIE_LINGUA } = await import('@/lingua/servidor');
const { apagarVaga: acaoApagar, colarVaga, confirmarVaga: acaoConfirmar, responderVagas } = await import('../acoes');
const { default: PaginaDaCasa } = await import('../page');
const { default: PaginaDasVagas } = await import('../vagas/page');
const { default: PaginaDaVagaNova } = await import('../vagas/nova/page');
const { default: PaginaDaVaga, generateViewport } = await import('../vagas/[id]/page');

const semBanco = !inject('bancoDisponivel');
afterAll(fecharDb);
beforeEach(() => {
  navegador.clear();
  chamar.mockClear();
});
afterEach(() => vi.unstubAllEnvs());

/** An invented person, signed in, past the first consent. */
async function pessoa({ estado = 'interrogando', cobertura }: { estado?: t.EstadoSessao; cobertura: number | null }) {
  const r = await entrar({ provedor: 'github', idNoProvedor: `vagas-${randomUUID()}`, email: null, nome: 'Inventada' });
  if (r.tipo !== 'entrou') throw new Error(r.tipo);
  await assinarConta(r.conta.id);
  const { id } = (await sessaoDaConta(r.conta.id))!;
  await registrarConsentimento(id, 'v4');
  await db().update(t.sessoes).set({ estado }).where(eq(t.sessoes.id, id));
  if (cobertura !== null) await db().insert(t.plano).values({ sessaoId: id, cobertura });
  navegador.set(COOKIE_CONTA, r.acesso);
  return id;
}

const liberada = () => pessoa({ cobertura: 78 });
const travada = (estado: t.EstadoSessao = 'interrogando') => pessoa({ estado, cobertura: 34 });

async function vaga(sessaoId: string, cargo: string | null, empresa: string | null = 'Lumen Inventada') {
  await responderConsentimentoVagas(sessaoId, true);
  const r = await criarVaga(sessaoId, { texto: 'Lumen Inventada is hiring. Kafka.', empresa, cargo, link: null });
  if (r.tipo !== 'criada') throw new Error(r.tipo);
  return r.vaga.id;
}

const ler = (vagaId: string, lingua: 'en' | 'pt' | 'outra' = 'en') =>
  gravarLeitura(vagaId, {
    empresa: 'Lumen Inventada',
    cargo: 'Backend Engineer',
    senioridade: null,
    lingua,
    requisitos: [
      { texto: 'Kafka', tipo: 'obrigatorio', accomplishmentIds: [] },
      { texto: 'Go', tipo: 'desejavel', accomplishmentIds: [] },
    ],
    rascunhos: [],
  });

async function html(no: Parameters<typeof prerender>[0]): Promise<string> {
  const { prelude } = await prerender(no);
  return new Response(prelude).text();
}
const abrirLista = async () => html(await PaginaDasVagas());
const daVaga = (id: string) => ({ params: Promise.resolve({ id }), searchParams: Promise.resolve({}) });
const abrirVaga = async (id: string) => html(await PaginaDaVaga(daVaga(id)));
const abrirNova = async () => html(await PaginaDaVagaNova());

/** Where `redirect()` sends: Next reads the digest of what it throws. */
async function paraOnde(promessa: Promise<unknown>): Promise<string> {
  const erro = await promessa.then(
    () => null,
    (e: unknown) => e,
  );
  const digest = (erro as { digest?: string } | null)?.digest;
  if (!digest?.startsWith('NEXT_REDIRECT')) throw new Error(`expected a redirect, got ${String(erro)}`);
  return digest.split(';')[2];
}

const form = (campos: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(campos)) f.append(k, v);
  return f;
};
const ANUNCIO = 'Lumen Inventada is hiring a backend engineer. '.repeat(6);
const VAZIO = { erro: null, valores: {} };

/** Reads the app in English: the lock on, and the cookie. */
function emIngles() {
  vi.stubEnv('INGLES', 'ligado');
  navegador.set(COOKIE_LINGUA, 'en');
}

/** Only the screen, without the frame around it. */
const tela = (pagina: string) => /<main[\s\S]*<\/main>/.exec(pagina)![0];
const semTags = (trecho: string) => trecho.replace(/<[^>]+>/g, ' ').replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
/** The links of the screen, and what each one says. */
const links = (pagina: string) =>
  [...tela(pagina).matchAll(/<a [^>]*?href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => [m[1], semTags(m[2])]);
/** The Vagas of the list, without the link to add one. */
const listadas = (pagina: string) => links(pagina).filter(([href]) => href !== '/casa/vagas/nova');

/** What a screen of the Vagas could write of the person. */
async function guardado(id: string) {
  return {
    sessao: await db().select().from(t.sessoes).where(eq(t.sessoes.id, id)),
    vagas: await db().select().from(t.vagas).where(eq(t.vagas.sessaoId, id)),
    requisitos: await db().select().from(t.requisitos).where(eq(t.requisitos.sessaoId, id)),
    plano: await db().select().from(t.plano).where(eq(t.plano.sessaoId, id)),
    mensagens: await db().select().from(t.mensagens).where(eq(t.mensagens.sessaoId, id)),
    geracoes: await db().select().from(t.geracoes).where(eq(t.geracoes.sessaoId, id)),
    eventos: await db().select().from(t.eventos).where(eq(t.eventos.sessaoId, id)),
    chamadas: await db().select().from(t.chamadasLlm).where(eq(t.chamadasLlm.sessaoId, id)),
    affiliations: await db().select().from(t.affiliations).where(eq(t.affiliations.sessaoId, id)),
    accomplishments: await db().select().from(t.accomplishments).where(eq(t.accomplishments.sessaoId, id)),
  };
}

describe.skipIf(semBanco)('the list of Vagas', () => {
  it('shows each Vaga with the situation the app already has, the newest first', async () => {
    const id = await liberada();
    const conferida = await vaga(id, 'Uma conferida');
    await ler(conferida);
    await confirmarVaga(id, conferida, { empresa: 'Lumen Inventada', cargo: 'Uma conferida', respostas: new Map() });
    const lida = await vaga(id, 'Uma lida');
    await ler(lida);
    const falhou = await vaga(id, 'Uma que falhou');
    await marcarEstagioDaLeitura(falhou, 'leitura_falhou');
    const lendo = await vaga(id, null, null);

    const pagina = await abrirLista();
    expect(listadas(pagina)).toEqual([
      [`/casa/vagas/${lendo}`, 'Vaga sem cargo Lendo a vaga'],
      [`/casa/vagas/${falhou}`, 'Uma que falhou Lumen Inventada Não consegui ler'],
      [`/casa/vagas/${lida}`, 'Uma lida Lumen Inventada Falta conferir'],
      [`/casa/vagas/${conferida}`, 'Uma conferida Lumen Inventada Conferida'],
    ]);
    expect(links(pagina)).toContainEqual(['/casa/vagas/nova', 'Achei uma vaga']);
  });

  it("shows only the account's own Vagas, and none that was erased", async () => {
    await vaga(await liberada(), 'Da outra pessoa');
    const id = await liberada();
    const minha = await vaga(id, 'A minha');
    await apagarVaga(id, await vaga(id, 'A que apaguei'));

    const pagina = await abrirLista();
    expect(listadas(pagina).map(([href]) => href)).toEqual([`/casa/vagas/${minha}`]);
    expect(pagina).not.toContain('Da outra pessoa');
  });

  it('with none yet, says so and offers the first', async () => {
    await liberada();
    const pagina = await abrirLista();
    expect(pagina).toContain('Nenhuma vaga ainda');
    expect(links(pagina)).toEqual([['/casa/vagas/nova', 'Achei uma vaga']]);
  });

  it.each([
    ['consentiu', '/casa/conversa', 'Começar pela sua carreira'],
    ['importou', '/casa/conversa', 'Continuar a conversa'],
    ['interrogando', '/casa/conversa', 'Continuar a conversa'],
    ['gerando', '/casa/curriculo', 'Ver o currículo'],
  ] as const)('before it opens (%s), says what is missing and goes on to %s: "%s"', async (estado, caminho, texto) => {
    await travada(estado);
    const pagina = await abrirLista();
    expect(pagina).toContain('As vagas ainda não liberaram');
    expect(pagina).toContain('Libera quando o seu currículo passar de 70% coberto ou o currículo geral ficar pronto');
    expect(semTags(tela(pagina))).toContain('34%');
    expect(links(pagina)).toEqual([[caminho, texto]]);
  });

  it.each([
    ['locked', 34],
    ['locked, before the first plan', null],
  ])('opening it %s writes nothing', async (_quando, cobertura) => {
    const id = await pessoa({ estado: 'importou', cobertura });
    const antes = await guardado(id);
    expect(await abrirLista()).toContain('As vagas ainda não liberaram');
    expect(await guardado(id)).toEqual(antes);
  });

  it('opening it with a Vaga being read writes nothing and calls no model', async () => {
    const id = await liberada();
    await vaga(id, 'Sendo lida');
    const antes = await guardado(id);
    expect(antes.sessao[0].vagasLiberadasEm).toBeNull();
    await abrirLista();
    await abrirLista();
    // A reading would start in the background.
    await new Promise((fim) => setTimeout(fim, 200));
    expect(await guardado(id)).toEqual(antes);
    expect(chamar).not.toHaveBeenCalled();
  });

  it('opens only to who may: signed out, unpaid or owing the consent, it is the way in', async () => {
    expect(await paraOnde(PaginaDasVagas())).toBe('/entrar');
    const semAssinar = await entrar({ provedor: 'github', idNoProvedor: `vagas-${randomUUID()}`, email: null, nome: 'Inventada' });
    if (semAssinar.tipo !== 'entrou') throw new Error(semAssinar.tipo);
    navegador.set(COOKIE_CONTA, semAssinar.acesso);
    expect(await paraOnde(PaginaDasVagas())).toBe('/casa');
    await assinarConta(semAssinar.conta.id);
    expect(await paraOnde(PaginaDasVagas())).toBe('/casa');
  });

  it('the old home still lists the Vagas and leads to a new one', async () => {
    const id = await liberada();
    const v = await vaga(id, 'A minha');
    const casa = await html(await PaginaDaCasa({ searchParams: Promise.resolve({}) }));
    expect(casa).toContain('id="candidaturas-titulo"');
    expect(links(casa)).toContainEqual([`/casa/vagas/${v}`, 'A minha Lumen Inventada · Lendo a vaga']);
    expect(links(casa)).toContainEqual(['/casa/vagas/nova', 'Achei uma vaga']);
  });

  it('in English, what the posting says keeps its own language', async () => {
    emIngles();
    const id = await liberada();
    await ler(await vaga(id, null));
    const pagina = await abrirLista();
    for (const texto of ['Jobs', 'I found a job', 'Not checked yet']) expect(pagina).toContain(texto);
    expect(pagina).not.toMatch(/Achei uma vaga|Falta conferir/);
    expect(pagina).toMatch(/<strong lang="en">Backend Engineer<\/strong>/);
    // A third language: it is none of the app's, so it is said to be unknown.
    await ler(await vaga(id, 'Ingeniero'), 'outra');
    expect(await abrirLista()).toMatch(/<strong lang="">Ingeniero<\/strong>/);

    await liberada();
    expect(await abrirLista()).toContain('No jobs yet');
    await travada();
    expect(await abrirLista()).toContain('Jobs aren’t open yet');
  });

  it('with the lock off, is in Portuguese even with the cookie in English', async () => {
    emIngles();
    vi.stubEnv('INGLES', '');
    await liberada();
    const pagina = await abrirLista();
    expect(pagina).toContain('Nenhuma vaga ainda');
    expect(pagina).not.toContain('No jobs yet');
  });
});

describe.skipIf(semBanco)('"Achei uma vaga"', () => {
  it('before it opens, goes to the page that says what is missing, and so does a paste sent by hand', async () => {
    const id = await travada();
    await responderConsentimentoVagas(id, true);
    expect(await paraOnde(PaginaDaVagaNova())).toBe('/casa/vagas');
    expect(await paraOnde(colarVaga(VAZIO, form({ texto: ANUNCIO })))).toBe('/casa/vagas');
    expect((await guardado(id)).vagas).toEqual([]);
  });

  it.each(['pt', 'en'])('asks for the consent first, the whole text in Portuguese and without Clio (interface in %s)', async (lingua) => {
    if (lingua === 'en') emIngles();
    await liberada();
    const pagina = await abrirNova();
    const aceite = /<section [^>]*lang="pt-BR"[^>]*>([\s\S]*?)<\/section>/.exec(tela(pagina))![1];
    const dito = semTags(aceite);
    for (const paragrafo of textoDoConsentimento(CONSENTIMENTO_VAGAS_VERSAO))
      expect(dito).toContain(paragrafo.map((p) => p.texto).join(' ').replace(/\s+/g, ' ').trim());
    expect(dito).toContain('Antes da primeira vaga');
    expect(dito).toMatch(/Aceito, colar a vaga Agora não$/);
    expect(tela(pagina)).not.toContain('clio-rosto');
    expect(tela(pagina)).not.toContain('<textarea');
  });

  it('a no goes back to the list and is kept; coming back asks again, and a yes goes on to the paste', async () => {
    emIngles();
    const id = await liberada();
    const antes = await guardado(id);
    expect(await paraOnde(responderVagas(form({ resposta: 'nao' })))).toBe('/casa/vagas');
    const recusou = (await guardado(id)).sessao[0];
    expect(recusou.recusouVagasEm).toBeInstanceOf(Date);
    expect(recusou.vagasConsentiuEm).toBeNull();
    expect(await abrirNova()).toContain('Antes da primeira vaga');

    expect(await paraOnde(responderVagas(form({ resposta: 'sim' })))).toBe('/casa/vagas/nova');
    const { sessao, eventos } = await guardado(id);
    // Only the date, as always: no version, language or event of its own.
    expect(sessao[0]).toEqual({ ...recusou, vagasLiberadasEm: expect.any(Date), vagasConsentiuEm: expect.any(Date) });
    expect(eventos).toEqual(antes.eventos);
    expect(await abrirNova()).toContain('<textarea');
  });

  it('shows the paste form and how many are left, with the way back to the list', async () => {
    const id = await liberada();
    await responderConsentimentoVagas(id, true);
    const pagina = await abrirNova();
    for (const texto of ['O texto da vaga', 'Empresa (opcional)', 'Cargo (opcional)', 'Link da vaga (opcional)', 'Ler a vaga']) {
      expect(pagina).toContain(texto);
    }
    expect(semTags(tela(pagina))).toContain('Você ainda pode colar 15 vagas neste trimestre. A contagem volta a zero em');
    expect(links(pagina)).toEqual([['/casa/vagas', 'Todas as vagas']]);
  });

  it('the last one and the limit say so, and an erased Vaga still counts', async () => {
    const id = await liberada();
    await db().update(t.sessoes).set({ limiteVagas: 2 }).where(eq(t.sessoes.id, id));
    await apagarVaga(id, await vaga(id, 'A que apaguei'));
    expect(semTags(tela(await abrirNova()))).toContain('Esta é a sua última vaga neste trimestre.');

    await vaga(id, 'A outra');
    const pagina = await abrirNova();
    expect(pagina).toContain('Você usou as 2 vagas deste trimestre');
    expect(semTags(tela(pagina))).toMatch(/A contagem volta a zero em .+, na renovação\. Apagar uma vaga não devolve o lugar dela\./);
    expect(pagina).not.toContain('<textarea');
    expect(await paraOnde(colarVaga(VAZIO, form({ texto: ANUNCIO })))).toBe('/casa/vagas/nova');
    expect((await guardado(id)).vagas).toHaveLength(2);
  });

  it('without a limit, as in MODO=local, says nothing of it', async () => {
    const id = await liberada();
    await responderConsentimentoVagas(id, true);
    await db().update(t.sessoes).set({ limiteVagas: SEM_LIMITE_DE_VAGAS }).where(eq(t.sessoes.id, id));
    expect(semTags(tela(await abrirNova()))).not.toMatch(/neste trimestre|A contagem/);
  });

  it('a paste that does not fit comes back whole; one that does starts one reading', async () => {
    const id = await liberada();
    await responderConsentimentoVagas(id, true);
    const campos = { texto: 'Só o título', empresa: 'Lumen Inventada', cargo: 'Dev', link: '' };
    expect(await colarVaga(VAZIO, form(campos))).toEqual({ erro: 'texto_curto', valores: campos });
    expect((await guardado(id)).vagas).toEqual([]);

    const destino = await paraOnde(colarVaga(VAZIO, form({ ...campos, texto: ANUNCIO })));
    const { vagas } = await guardado(id);
    expect(vagas).toHaveLength(1);
    expect(destino).toBe(`/casa/vagas/${vagas[0].id}`);
    await vi.waitFor(() => expect(chamar).toHaveBeenCalledTimes(1));
  });

  it('in English, the form and the limit are in English', async () => {
    emIngles();
    const id = await liberada();
    await responderConsentimentoVagas(id, true);
    const pagina = await abrirNova();
    for (const texto of ['I found a job', 'Company (optional)', 'Read the job', 'All jobs']) expect(pagina).toContain(texto);
    expect(semTags(tela(pagina))).toContain('You can still paste 15 jobs this quarter. The count goes back to zero on');
    expect(semTags(tela(pagina))).not.toMatch(/vaga|opcional|trimestre/i);

    await db().update(t.sessoes).set({ limiteVagas: 0 }).where(eq(t.sessoes.id, id));
    expect(await abrirNova()).toContain('You’ve used all 0 of this quarter’s jobs');
  });
});

describe.skipIf(semBanco)('a Vaga on its way in', () => {
  it('reading: says so with Clio, and opening it again starts no other reading', async () => {
    const id = await liberada();
    const v = await vaga(id, 'Dev');
    for (const _vez of [1, 2, 3]) {
      const pagina = await abrirVaga(v);
      expect(tela(pagina)).toContain('Lendo a vaga');
      expect(tela(pagina)).toContain('clio-rosto');
      expect(links(pagina)).toEqual([['/casa/vagas', 'Todas as vagas']]);
      await abrirLista();
    }
    // Two pages at once, as two tabs.
    await Promise.all([abrirVaga(v), abrirVaga(v)]);
    await vi.waitFor(() => expect(chamar).toHaveBeenCalled());
    await new Promise((fim) => setTimeout(fim, 200));
    expect(chamar).toHaveBeenCalledTimes(1);
    expect((await guardado(id)).vagas[0].estagio).toBe('lendo');
  });

  it('a failed reading says whose fault it is, without Clio, and only the button tries again', async () => {
    const id = await liberada();
    const v = await vaga(id, 'Dev');
    await marcarEstagioDaLeitura(v, 'leitura_falhou');
    const antes = await guardado(id);
    const pagina = await abrirVaga(v);
    const alerta = /<div role="alert"[^>]*>([\s\S]*?)<\/div>/.exec(pagina)![1];
    expect(semTags(alerta)).toBe('Não consegui ler a vaga Deu um erro do meu lado, não no que você colou.');
    expect(pagina).toContain('Tentar de novo');
    expect(pagina).toContain('Apagar esta vaga');
    expect(tela(pagina)).not.toContain('clio-rosto');
    expect(await guardado(id)).toEqual(antes);
    expect(chamar).not.toHaveBeenCalled();
  });

  it('read: the company, the role and each gap to confirm, as the database has them', async () => {
    const id = await liberada();
    const v = await vaga(id, null, null);
    await ler(v, 'pt');
    const pagina = await abrirVaga(v);
    expect(pagina).toMatch(/<h1 lang="pt-BR">Backend Engineer<\/h1>/);
    expect(pagina).toContain('Esta vaga é em português, mas o currículo que eu faço é sempre em inglês.');
    expect(pagina).toContain('A vaga pede 2 coisas. 0 já estão no que você me contou.');
    expect(pagina).toMatch(/<input [^>]*name="empresa"[^>]*value="Lumen Inventada"/);
    expect(pagina).toMatch(/<input [^>]*name="cargo"[^>]*value="Backend Engineer"/);
    const { requisitos } = await guardado(id);
    for (const { id: lacuna } of requisitos) {
      for (const resposta of ['ja_usei', 'nao_usei']) {
        expect(pagina).toMatch(new RegExp(`<input [^>]*name="lacuna-${lacuna}"[^>]*value="${resposta}"`));
      }
    }
    expect(chamar).not.toHaveBeenCalled();

    // An error gives back what was typed and marked: unmarked, a gap would count as "não usei".
    const errado = { empresa: 'x'.repeat(201), cargo: 'Dev', [`lacuna-${requisitos[0].id}`]: 'ja_usei' };
    expect(await acaoConfirmar(v, VAZIO, form(errado))).toEqual({ erro: 'empresa_longa', valores: errado });
    expect((await guardado(id)).vagas[0].estagio).toBe('lida');

    const dados = form({ empresa: 'Lumen Inventada', cargo: 'Backend Engineer', [`lacuna-${requisitos[0].id}`]: 'ja_usei' });
    expect(await paraOnde(acaoConfirmar(v, VAZIO, dados))).toBe(`/casa/vagas/${v}?salvo=1`);
    const depois = await guardado(id);
    expect(depois.vagas[0].estagio).toBe('confirmada');
    expect(depois.requisitos.find((q) => q.id === requisitos[0].id)!.resposta).toBe('ja_usei');
  });

  it('in English, each stage is in English, and the posting keeps its own language', async () => {
    emIngles();
    const id = await liberada();
    const v = await vaga(id, null, null);
    expect(await abrirVaga(v)).toContain('Reading the job');
    await marcarEstagioDaLeitura(v, 'leitura_falhou');
    const falhou = await abrirVaga(v);
    for (const texto of ['I couldn’t read the job', 'Try again', 'Delete this job']) expect(falhou).toContain(texto);

    await ler(v, 'pt');
    const lida = await abrirVaga(v);
    for (const texto of ['This job is in Portuguese', 'Check the company and the role', 'I’ve used it', 'Required', 'Save']) {
      expect(lida).toContain(texto);
    }
    // The group of each gap is named by the gap's own words, in their language.
    const nome = /<span id="([^"]+)" lang="pt-BR">Kafka<\/span>/.exec(lida)![1];
    expect(lida).toMatch(new RegExp(`<div [^>]*role="radiogroup"[^>]*aria-labelledby="${nome}"`));
    expect(semTags(tela(lida))).not.toMatch(/Esta vaga|Confira|Já usei|Obrigatório|Salvar|Apagar/);
  });

  it('once confirmed, stays on the old frame, in Portuguese, until #30', async () => {
    emIngles();
    const id = await liberada();
    const v = await vaga(id, null, null);
    await ler(v);
    expect(await generateViewport(daVaga(v))).toEqual(VIEWPORT_CLARO);
    await confirmarVaga(id, v, { empresa: 'Lumen Inventada', cargo: 'Dev', respostas: new Map() });
    const pagina = await abrirVaga(v);
    expect(pagina).not.toContain('clio-app');
    expect(pagina).toContain('class="envio confirmar-vaga"');
    for (const texto of ['Confira a empresa e o cargo', 'Já usei', 'Obrigatório', 'Apagar esta vaga']) expect(pagina).toContain(texto);
    expect(await generateViewport(daVaga(v))).toEqual({});
  });

  it('erasing one goes back to the list, and never reaches another account', async () => {
    const dela = await liberada();
    const outra = await vaga(dela, 'Da outra pessoa');
    const id = await liberada();
    const v = await vaga(id, 'A que apaguei');
    expect(await paraOnde(acaoApagar(v))).toBe('/casa/vagas');
    expect(listadas(await abrirLista())).toEqual([]);

    const antes = await guardado(dela);
    expect(await paraOnde(acaoApagar(outra))).toBe('/casa/vagas');
    expect(await guardado(dela)).toEqual(antes);
  });

  it("another account's, or an erased one, is a 404 and starts nothing", async () => {
    const outra = await vaga(await liberada(), 'Da outra pessoa');
    const id = await liberada();
    const apagada = await vaga(id, 'Apagada');
    await apagarVaga(id, apagada);
    for (const v of [outra, apagada, 'nada']) {
      await expect(PaginaDaVaga(daVaga(v))).rejects.toMatchObject({ digest: 'NEXT_HTTP_ERROR_FALLBACK;404' });
    }
    await new Promise((fim) => setTimeout(fim, 100));
    expect(chamar).not.toHaveBeenCalled();
  });
});

describe("the Vagas' styles", () => {
  it('reach only the new frame, never an old screen', () => {
    const css = readFileSync(path.join(__dirname, 'vagas.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const seletores = [...css.matchAll(/([^{}]+)\{/g)].map((m) => m[1].trim()).filter((s) => !s.startsWith('@'));
    expect(seletores.length).toBeGreaterThan(10);
    expect(seletores.flatMap((s) => s.split(',')).filter((s) => !s.trim().startsWith('.clio-app '))).toEqual([]);
  });
});
