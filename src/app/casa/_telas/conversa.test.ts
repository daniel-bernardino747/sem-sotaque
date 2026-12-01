// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { eq } from 'drizzle-orm';
import { createElement, type ComponentProps } from 'react';
import { prerender } from 'react-dom/static';
import { afterAll, afterEach, beforeEach, describe, expect, inject, it, vi } from 'vitest';

import { planoVazio } from '@/avaliador';
import { assinarConta } from '@/assinatura/falso';
import {
  confirmarVaga,
  criarVaga,
  entrar,
  gravarImportacao,
  gravarLeitura,
  gravarPlano,
  iniciarInterrogatorio,
  mensagensDaSessao,
  registrarConsentimento,
  registrarMensagem,
  responderConsentimentoVagas,
  sessaoDaConta,
  vagaDaSessao,
} from '@/db';
import { db, fecharDb } from '@/db/client';
import { mensagens } from '@/db/schema';
import type { Lingua } from '@/lingua';

/** The browser's cookies, as `next/headers` would read them in a request. */
const navegador = new Map<string, string>();
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (nome: string) => (navegador.has(nome) ? { name: nome, value: navegador.get(nome) } : undefined),
  }),
}));
// `connection()` marks a page as per request; outside a request it throws.
vi.mock('next/server', async (original) => ({ ...(await original<object>()), connection: async () => {} }));
// The chat asks the router to read the page again.
vi.mock('next/navigation', async (original) => ({ ...(await original<object>()), useRouter: () => ({ refresh() {} }) }));

const { COOKIE_CONTA } = await import('@/conta/acesso');
const { ProvedorDaLingua } = await import('@/lingua/cliente');
const { COOKIE_LINGUA } = await import('@/lingua/servidor');
const { default: PaginaDaConversa } = await import('../conversa/page');
const { default: PaginaDaConversaDaVaga } = await import('../vagas/[id]/conversa/page');
const { Chat } = await import('./chat');

const semBanco = !inject('bancoDisponivel');
afterAll(fecharDb);
beforeEach(() => navegador.clear());
afterEach(() => vi.unstubAllEnvs());

const PERGUNTA = 'Quantos pedidos passavam por dia?';

/** An invented person, signed in, with a question waiting. */
async function conversando() {
  const r = await entrar({ provedor: 'github', idNoProvedor: `conversa-${randomUUID()}`, email: null, nome: 'Inventada' });
  if (r.tipo !== 'entrou') throw new Error(r.tipo);
  await assinarConta(r.conta.id);
  const { id } = (await sessaoDaConta(r.conta.id))!;
  await registrarConsentimento(id, 'v4');
  await gravarImportacao(id, { formato: 'texto', textoExtraido: 'Loja Inventada — Dev', corpus: { affiliations: [], accomplishments: [], linhas: [] } });
  await iniciarInterrogatorio(id);
  await registrarMensagem(id, { papel: 'assistente', conteudo: 'O que o painel mostrava?' });
  await registrarMensagem(id, { papel: 'pessoa', conteudo: 'os pedidos do dia' });
  await registrarMensagem(id, { papel: 'assistente', conteudo: PERGUNTA });
  navegador.set(COOKIE_CONTA, r.acesso);
  return id;
}

/** The same person, with a question waiting in a Vaga's conversation. */
async function conversandoSobreAVaga() {
  const id = await conversando();
  await responderConsentimentoVagas(id, true);
  const r = await criarVaga(id, { texto: 'Acme Inventada: Kafka.', empresa: null, cargo: null, link: null });
  if (r.tipo !== 'criada') throw new Error(r.tipo);
  await gravarLeitura(r.vaga.id, {
    empresa: 'Acme Inventada',
    cargo: 'Dev',
    senioridade: null,
    lingua: 'en',
    requisitos: [{ texto: 'Kafka', tipo: 'obrigatorio', accomplishmentIds: [] }],
    rascunhos: [],
  });
  const requisito = (await vagaDaSessao(id, r.vaga.id))!.requisitos[0];
  await confirmarVaga(id, r.vaga.id, { empresa: 'Acme Inventada', cargo: 'Dev', respostas: new Map([[requisito.id, 'ja_usei']]) });
  const assunto = { tipo: 'lacuna' as const, id: requisito.id, desde: 0, objetivo: [] };
  await gravarPlano(id, { ...planoVazio(), assunto }, r.vaga.id);
  await registrarMensagem(id, { papel: 'assistente', conteudo: 'Onde você usou Kafka?', vagaId: r.vaga.id });
  return r.vaga.id;
}

/** The whole conversation was an hour ago. */
async function passouUmaHora(sessaoId: string) {
  for (const m of await mensagensDaSessao(sessaoId)) {
    await db().update(mensagens).set({ createdAt: new Date(m.createdAt.getTime() - 60 * 60_000) }).where(eq(mensagens.id, m.id));
  }
}

async function html(no: Parameters<typeof prerender>[0]): Promise<string> {
  const { prelude } = await prerender(no);
  return new Response(prelude).text();
}
const abrirGeral = async () => html(await PaginaDaConversa());
const abrirDaVaga = async (id: string) => html(await PaginaDaConversaDaVaga({ params: Promise.resolve({ id }) }));

/** Reads the app in English: the lock on, and the cookie. */
function emIngles() {
  vi.stubEnv('INGLES', 'ligado');
  navegador.set(COOKIE_LINGUA, 'en');
}

/** What one element has inside, up to its closing tag (none of its kind inside it). */
const dentro = (pagina: string, abertura: RegExp, fecha: string) => {
  const inicio = abertura.exec(pagina);
  if (!inicio) return null;
  const de = inicio.index + inicio[0].length;
  return pagina.slice(de, pagina.indexOf(fecha, de));
};
const historico = (pagina: string) => dentro(pagina, /<ol class="clio-historico"[^>]*>/, '</ol>');
const anuncio = (pagina: string) => dentro(pagina, /<div [^>]*aria-live="polite"[^>]*>/, '</div>');

describe.skipIf(semBanco)('the conversation in the frame', () => {
  it('the foot comes after the whole conversation, which fills the screen while there is a field: the foot starts below it', async () => {
    await conversando();
    const geral = await abrirGeral();
    const daVaga = await abrirDaVaga(await conversandoSobreAVaga());
    for (const pagina of [geral, daVaga]) {
      const [tela, rodape] = pagina.split('</main>');
      expect(tela).toContain('clio-compositor');
      expect(tela).not.toContain('Apagar meus dados');
      expect(rodape.split('Apagar meus dados')).toHaveLength(2);
    }
    const css = readFileSync(path.join(__dirname, 'conversa.css'), 'utf8').replace(/\s+/g, ' ');
    expect(css).toMatch(/\.clio-app \.clio-tela:has\(\.clio-compositor\) \{[^}]*min-height: calc\(100dvh - 57px\);/);
  });

  it("sets the question waiting apart, with Clio's face, after the compact history", async () => {
    await conversando();
    const pagina = await abrirGeral();
    expect(historico(pagina)).toContain('O que o painel mostrava?');
    expect(historico(pagina)).toContain('os pedidos do dia');
    expect(historico(pagina)).not.toContain(PERGUNTA);
    const atual = pagina.slice(pagina.indexOf('class="clio-pergunta"'));
    expect(atual).toMatch(/<img [^>]*src="\/clio\/clio-rosto\.webp"[^>]*alt="Clio"|<img [^>]*alt="Clio"[^>]*src="\/clio\/clio-rosto\.webp"/);
    expect(atual).toContain(PERGUNTA);
    expect(pagina.split(PERGUNTA)).toHaveLength(2);
  });

  it('only the finished question is announced, never the history', async () => {
    await conversando();
    const pagina = await abrirGeral();
    expect(anuncio(pagina)).toContain(PERGUNTA);
    expect(anuncio(pagina)).not.toContain('os pedidos do dia');
    expect(pagina.match(/aria-live="polite"/g)).toHaveLength(1);
  });

  it('while the first question is owed, nothing is announced and the region is already there', async () => {
    const id = await conversando();
    await db().delete(mensagens).where(eq(mensagens.sessaoId, id));
    const pagina = await abrirGeral();
    expect(anuncio(pagina)).toBe('');
  });

  it('the general one goes back to the home, and is marked in the menu that a computer keeps (V8)', async () => {
    await conversando();
    const pagina = await abrirGeral();
    expect(pagina).toMatch(/class="[^"]*clio-voltar[^"]*" href="\/casa"/);
    expect(pagina).toContain('clio-conversando');
    expect(pagina).toMatch(/<a href="\/casa\/conversa" aria-current="page">/);
  });

  it("a Vaga's goes back to the Vaga, and shows only its own messages", async () => {
    const vagaId = await conversandoSobreAVaga();
    const pagina = await abrirDaVaga(vagaId);
    expect(pagina).toMatch(new RegExp(`class="[^"]*clio-voltar[^"]*" href="/casa/vagas/${vagaId}"`));
    expect(pagina).toContain('Onde você usou Kafka?');
    expect(pagina).not.toContain(PERGUNTA);
    expect(pagina).toContain('Voltar para a vaga');
    expect(pagina).not.toContain('>Terminei<');
  });

  it('before the interview, the import has no "Voltar" and no hidden menu', async () => {
    const r = await entrar({ provedor: 'github', idNoProvedor: `conversa-${randomUUID()}`, email: null, nome: 'Inventada' });
    if (r.tipo !== 'entrou') throw new Error(r.tipo);
    await assinarConta(r.conta.id);
    await registrarConsentimento((await sessaoDaConta(r.conta.id))!.id, 'v4');
    navegador.set(COOKIE_CONTA, r.acesso);
    expect(await abrirGeral()).not.toContain('clio-conversando');
  });

  it('back after a while, says where it goes on from and asks the question once', async () => {
    const id = await conversando();
    await passouUmaHora(id);
    const pagina = await abrirGeral();
    expect(pagina).toContain('Continuando de onde paramos');
    expect(pagina.split(PERGUNTA)).toHaveLength(2);
  });

  it('in English, only the controls change: what is said stays in Portuguese, and says so', async () => {
    emIngles();
    const id = await conversando();
    await passouUmaHora(id);
    const pagina = await abrirGeral();
    for (const controle of ['Résumé coverage', 'Your answer, in Portuguese', 'Send', 'Skip this one', 'I’m done']) expect(pagina).toContain(controle);
    expect(pagina).not.toMatch(/Currículo coberto|Sua resposta|Enviar|Pular esta|Terminei/);
    expect(pagina).toMatch(/<ol class="clio-historico" lang="pt-BR">/);
    expect(pagina).toMatch(/<div class="clio-pergunta"[^>]* lang="pt-BR"/);
    expect(pagina).toMatch(/<textarea [^>]*lang="pt-BR"/);
    expect(pagina).toMatch(/<p [^>]*lang="pt-BR"[^>]*>Continuando de onde paramos<\/p>/);
  });

  it("in English, a Vaga's conversation too", async () => {
    emIngles();
    const pagina = await abrirDaVaga(await conversandoSobreAVaga());
    expect(pagina).toContain('Back to the job');
    expect(pagina).not.toContain('Voltar para a vaga');
  });

  it('with the lock off, is in Portuguese even with the cookie in English', async () => {
    emIngles();
    vi.stubEnv('INGLES', '');
    await conversando();
    const pagina = await abrirGeral();
    for (const controle of ['Currículo coberto', 'Sua resposta', 'Enviar', 'Pular esta', 'Terminei']) expect(pagina).toContain(controle);
    expect(pagina).not.toMatch(/Résumé coverage|Your answer|Skip this one|I’m done/);
  });
});

describe('the offer to stop', () => {
  /** The chat at the offer, with one subject pending. */
  const oferta = (lingua: Lingua, mudar: Partial<ComponentProps<typeof Chat>> = {}) => {
    const chat = createElement(Chat, {
      conversa: 'sessao/geral',
      daPagina: 'sessao',
      endereco: '/casa/chat',
      inicial: [{ id: 'm1', papel: 'assistente', texto: 'Quer parar aqui?' }],
      progressoInicial: { fechadas: 1, total: 2, cobertura: 83 },
      opcoesIniciais: [{ id: 'o1', rotulo: 'Integrei o frete (Loja Inventada)' }],
      repetir: null,
      continuarAoAbrir: false,
      terminar: async () => {},
      retomada: false,
      casa: '/casa',
      curriculo: '/casa/curriculo',
      ...mudar,
    });
    return html(createElement(ProvedorDaLingua, { lingua } as ComponentProps<typeof ProvedorDaLingua>, chat));
  };

  it('stops, or goes back to a pending subject, in the words of always', async () => {
    const pagina = await oferta('pt');
    for (const texto of ['Parar e gerar meu currículo', 'Ou volte a um destes, que ficaram pendentes:', 'Integrei o frete']) expect(pagina).toContain(texto);
    expect(await oferta('pt', { retomada: true })).toContain('Parar e voltar para a minha página');
  });

  it('in English, the pending subjects stay in Portuguese, and say so', async () => {
    const pagina = await oferta('en');
    expect(pagina).not.toMatch(/Parar e|Ou volte/);
    expect(pagina).toMatch(/<button [^>]*lang="pt-BR"[^>]*>Integrei o frete \(Loja Inventada\)<\/button>/);
  });
});

describe("the conversation's styles", () => {
  const css = readFileSync(path.join(__dirname, 'conversa.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

  it('reach only the app, never the panel', () => {
    const seletores = [...css.matchAll(/([^{}]+)\{/g)].map((m) => m[1].trim()).filter((s) => !/^(@|\d+%$)/.test(s));
    expect(seletores.length).toBeGreaterThan(20);
    expect(seletores.filter((s) => !/^(\.clio-app|html:has\(\.clio-app)/.test(s))).toEqual([]);
  });

  it('with little height, one block holds the question and the field, above the keyboard', () => {
    const bloco = /\.clio-apertada \.clio-agora \{([^}]*)\}/.exec(css)?.[1];
    expect(bloco).toMatch(/position: sticky;/);
    expect(bloco).toMatch(/bottom: var\(--clio-teclado/);
    expect(bloco).toMatch(/max-height: calc\(var\(--clio-altura/);
  });
});
