// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { randomUUID } from 'node:crypto';

import type Anthropic from '@anthropic-ai/sdk';
import { eq, sql } from 'drizzle-orm';
import { createElement, type ReactNode } from 'react';
import { prerender } from 'react-dom/static';
import { afterAll, afterEach, beforeEach, describe, expect, inject, it, vi } from 'vitest';

import { estadoDoPlano, planoVazio, type Assunto } from '@/avaliador';
import { assinarConta } from '@/assinatura/falso';
import {
  confirmarVaga,
  corpusDaSessao,
  decisoesDaSessao,
  criarGeracao,
  criarVaga,
  entrar,
  gravarImportacao,
  gravarLeitura,
  gravarPlano,
  iniciarInterrogatorio,
  mensagensDaSessao,
  registrarConsentimento,
  registrarMensagem,
  registrarMetric,
  responderConsentimentoVagas,
  sessaoDaConta,
  vagaDaSessao,
} from '@/db';
import { db, fecharDb } from '@/db/client';
import { accomplishments, affiliations, geracoes, sessoes, type EstadoSessao } from '@/db/schema';
import { criarClienteLlm, type SdkMinimo } from '@/llm/cliente';
import { MODELO_PADRAO } from '@/llm/precos';

import type { Guardados } from './nao-enviados';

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
// The generation, fake and never done: opening a screen must not start one.
const gerarCurriculo = vi.fn(() => new Promise<never>(() => {}));
vi.mock('@/geracao/pipeline', async (original) => ({ ...(await original<object>()), gerarCurriculo }));

// The real turn, with a model that never leaves this process and the fixed rules as the evaluator.
const modelo = vi.hoisted(() => ({ chamadas: 0, leu: '' }));
vi.mock('@/interrogatorio/turno', async (original) => {
  const real = await original<typeof import('@/interrogatorio/turno')>();
  const cliente = criarClienteLlm({ sdk: sdkFalso(), registrar: async () => {} });
  const turno: typeof real.turno = (id, entrada, opcoes) =>
    real.turno(id, entrada, { ...opcoes, cliente, avaliador: { classificador: null } });
  return { ...real, turno };
});

/** Each call asks a new question: "Pergunta nova 1?", "Pergunta nova 2?"… */
function sdkFalso(): SdkMinimo {
  return {
    beta: {
      messages: {
        stream(params) {
          modelo.leu = JSON.stringify(params.messages);
          const pergunta = `Pergunta nova ${++modelo.chamadas}?`;
          const ouvintes: ((d: string) => void)[] = [];
          return {
            on(_e: 'text', o: (d: string) => void) {
              ouvintes.push(o);
              return this;
            },
            async finalMessage() {
              ouvintes.forEach((o) => o(pergunta));
              return {
                id: 'msg_1',
                type: 'message',
                role: 'assistant',
                model: MODELO_PADRAO,
                content: [{ type: 'text', text: pergunta, citations: null }],
                stop_reason: 'end_turn',
                stop_sequence: null,
                usage: { input_tokens: 1, output_tokens: 1, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 },
              } as unknown as Anthropic.Beta.BetaMessage;
            },
          };
        },
      },
    },
  };
}

// What happens right after the next check that a conversation ended.
const checagem = vi.hoisted(() => ({ depois: null as (() => Promise<void>) | null }));
vi.mock('@/interrogatorio/fim', async (original) => {
  const real = await original<typeof import('@/interrogatorio/fim')>();
  const conversaTerminou: typeof real.conversaTerminou = async (...args) => {
    const terminou = await real.conversaTerminou(...args);
    const { depois } = checagem;
    checagem.depois = null;
    await depois?.();
    return terminou;
  };
  return { ...real, conversaTerminou };
});

const { COOKIE_CONTA } = await import('@/conta/acesso');
const { COOKIE_LINGUA } = await import('@/lingua/servidor');
const { DESPEDIDA_DO_FIM, DESPEDIDA_DO_TETO, DESPEDIDA_DO_TETO_NA_RETOMADA, encerrarInterrogatorio } = await import('@/interrogatorio/turno');
const { contarAlgo, continuarConversa, conversarSobreAVaga } = await import('../acoes');
const { POST } = await import('../chat/route');
const { POST: postDaVaga } = await import('../vagas/[id]/chat/route');
const { default: PaginaDaConversaDaVaga } = await import('../vagas/[id]/conversa/page');
const { default: PaginaDaConversa } = await import('../conversa/page');
const { default: PaginaDaVaga } = await import('../vagas/[id]/page');
const { ContextoDosGuardados } = await import('./memoria-dos-guardados');
const { chaveDaConversa, deixadosNaTela } = await import('./nao-enviados');
const { fazerTurno, mudarTela, telaInicial } = await import('./turno-na-tela');

const semBanco = !inject('bancoDisponivel');
afterAll(fecharDb);
beforeEach(() => {
  navegador.clear();
  modelo.chamadas = 0;
  checagem.depois = null;
  gerarCurriculo.mockClear();
});
afterEach(() => vi.unstubAllEnvs());

const html = async (no: Parameters<typeof prerender>[0]) => new Response((await prerender(no)).prelude).text();
const abrir = async () => html(await PaginaDaConversa());
/** What is said on a page, without its frame and its markup. */
const texto = (pagina: string) =>
  /<main[\s\S]*<\/main>/
    .exec(pagina)![0]
    .replace(/<script[\s\S]*?<\/script>|<!--[\s\S]*?-->/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
const botoes = (pagina: string) => [...pagina.matchAll(/<button type="submit"[^>]*>([^<]+)<\/button>/g)].map((m) => m[1]);
const temChat = (pagina: string) => pagina.includes('class="clio-conversa"');
const emIngles = () => {
  vi.stubEnv('INGLES', 'ligado');
  navegador.set(COOKIE_LINGUA, 'en');
};

const PERGUNTA = 'Quantos pedidos por dia?';
/** The session the page was made for: the person who signed in last. */
let daPagina = '';
const PARADA = 'Nenhuma pergunta esperando';

/**
 * An invented person, signed in, asked about the first of two stories, both
 * with no result. The company's block is done, so only the stories are open.
 */
async function conversando() {
  const r = await entrar({ provedor: 'github', idNoProvedor: `parada-${randomUUID()}`, email: null, nome: 'Inventada' });
  if (r.tipo !== 'entrou') throw new Error(r.tipo);
  await assinarConta(r.conta.id);
  const { id } = (await sessaoDaConta(r.conta.id))!;
  await registrarConsentimento(id, 'v4');
  await gravarImportacao(id, {
    formato: 'texto',
    textoExtraido: 'Loja Inventada — Dev',
    corpus: {
      affiliations: [{ ref: 'a1', organizacao: 'Loja Inventada', cargo: 'Dev', periodoOriginal: '2019 – 2021', stack: [] }],
      accomplishments: [
        { ref: 'c1', affiliationRef: 'a1', tipo: 'engineering', enunciado: 'Fiz o painel de pedidos' },
        { ref: 'c2', affiliationRef: 'a1', tipo: 'engineering', enunciado: 'Integrei o frete' },
      ],
      linhas: [],
    },
  });
  await db()
    .update(affiliations)
    .set({ periodoConfirmado: true, periodoInicio: '2019-01', descricaoPublica: 'uma loja inventada' })
    .where(eq(affiliations.sessaoId, id));
  await iniciarInterrogatorio(id);
  const [painel, frete] = (await corpusDaSessao(id)).accomplishments;
  await mudarAssunto(id, { tipo: 'accomplishment', id: painel.id, objetivo: [], desde: 0 });
  await registrarMensagem(id, { papel: 'assistente', conteudo: PERGUNTA });
  navegador.set(COOKIE_CONTA, r.acesso);
  daPagina = id;
  return { id, acesso: r.acesso, painel: painel.id, frete: frete.id };
}
type Conversando = Awaited<ReturnType<typeof conversando>>;

const mudarAssunto = (id: string, assunto: Assunto | null) => gravarPlano(id, { ...planoVazio(), assunto });
const mudarEstado = (id: string, estado: EstadoSessao) => db().update(sessoes).set({ estado }).where(eq(sessoes.id, id));
const responder = (id: string) => registrarMensagem(id, { papel: 'pessoa', conteudo: 'uns 40' });

type Acao = typeof continuarConversa;
/** Where `redirect()` sends: Next reads the digest of what it throws. */
const paraOnde = async (acao: Promise<unknown>) =>
  ((await acao.then(() => null, (e: unknown) => e)) as { digest?: string } | null)?.digest?.split(';')[2];

/** The button on a screen already open: what its form sends, pressed now. */
function botao(pagina: string, rotulo: string): () => Promise<string | undefined> {
  const aberta = daPagina;
  const acao: Acao = rotulo === 'Contar algo novo' ? contarAlgo : continuarConversa;
  const formulario = pagina.split('<form').find((f) => f.includes(`>${rotulo}</button>`))!.split('</form>')[0];
  const dados = new FormData();
  for (const [campo] of formulario.matchAll(/<input [^>]*>/g)) {
    const nome = /name="([^"]*)"/.exec(campo)?.[1];
    // `$…` are React's own fields.
    if (nome && !nome.startsWith('$')) dados.append(nome, /value="([^"]*)"/.exec(campo)?.[1] ?? '');
  }
  return () => paraOnde(acao(aberta, dados));
}

/** A turn as the chat asks for it, to its end. */
async function pedir(pedido: object = { tipo: 'continuar' }) {
  const r = await POST(new Request('http://localhost/casa/chat', { method: 'POST', body: JSON.stringify({ ...pedido, daPagina }) }));
  return { status: r.status, fluxo: await r.text() };
}
/** A turn for which `depois` happens once the route has checked that the conversation goes on. */
function quandoChecado(caminho: string, pedido: object, depois: () => Promise<void>): Request {
  checagem.depois = depois;
  return new Request(`http://localhost${caminho}`, { method: 'POST', body: JSON.stringify({ ...pedido, daPagina }) });
}
const falas = async (id: string) => (await mensagensDaSessao(id)).map((m) => m.conteudo);
const aberturas = async (id: string) => (await decisoesDaSessao(id)).filter((d) => d.decisao === 'retomou' || d.decisao === 'contar_algo_novo');

/** The interview ends as the app ends it, and the first résumé gets ready. Only the evaluator's end closes the subject. */
async function terminou(id: string, por: 'pessoa' | 'modelo' | 'teto' | 'avaliador', despedida?: string) {
  if (por === 'avaliador') await mudarAssunto(id, null);
  if (despedida) await registrarMensagem(id, { papel: 'assistente', conteudo: despedida });
  await encerrarInterrogatorio(id, por);
  await mudarEstado(id, 'pronto');
}

/** Everything in the database about a session, whatever the table. */
async function retrato(sessaoId: string) {
  const tabelas = await db().execute<{ nome: string }>(
    sql`select table_name as nome from information_schema.columns where table_schema = 'public' and column_name = 'sessao_id'`,
  );
  const linhas: Record<string, unknown> = {
    sessoes: await db().select().from(sessoes).where(eq(sessoes.id, sessaoId)),
    corpus: await corpusDaSessao(sessaoId),
  };
  for (const { nome } of tabelas) {
    linhas[nome] = await db().execute(sql`select t::text from ${sql.identifier(nome)} t where sessao_id = ${sessaoId} order by 1`);
  }
  return linhas;
}

/** The same person, with a confirmed Vaga that asks for something she used. */
async function comVaga() {
  const s = await conversando();
  await responderConsentimentoVagas(s.id, true);
  const criada = await criarVaga(s.id, { texto: 'Acme Inventada: Kafka.', empresa: null, cargo: null, link: null });
  if (criada.tipo !== 'criada') throw new Error(criada.tipo);
  const vaga = criada.vaga.id;
  await gravarLeitura(vaga, {
    empresa: 'Acme Inventada',
    cargo: 'Dev',
    senioridade: null,
    lingua: 'en',
    requisitos: [{ texto: 'Kafka', tipo: 'obrigatorio', accomplishmentIds: [] }],
    rascunhos: [],
  });
  const kafka = (await vagaDaSessao(s.id, vaga))!.requisitos[0].id;
  await confirmarVaga(s.id, vaga, { empresa: 'Acme Inventada', cargo: 'Dev', respostas: new Map([[kafka, 'ja_usei']]) });
  const params = () => ({ params: Promise.resolve({ id: vaga }) });
  return {
    ...s,
    vaga,
    kafka,
    tela: () => PaginaDaConversaDaVaga(params()),
    pedirDaVaga: async () => {
      const r = await postDaVaga(new Request('http://localhost', { method: 'POST', body: JSON.stringify({ tipo: 'continuar', daPagina: s.id }) }), params());
      return { status: r.status, fluxo: await r.text() };
    },
    dizer: (papel: 'assistente' | 'pessoa', conteudo: string) => registrarMensagem(s.id, { papel, conteudo, vagaId: vaga }),
    mudar: (assunto: Assunto | null) => gravarPlano(s.id, { ...planoVazio(), assunto }, vaga),
  };
}
type ComVaga = Awaited<ReturnType<typeof comVaga>>;
const sobreKafka = (s: ComVaga): Assunto => ({ tipo: 'lacuna', id: s.kafka, objetivo: [], desde: 0 });

describe.skipIf(semBanco)('opening a conversation that ended', () => {
  it.each<[string, (s: Conversando) => Promise<unknown>]>([
    ['with nothing more to ask', (s) => terminou(s.id, 'avaliador', DESPEDIDA_DO_FIM)],
    ['by "Terminei", with a question unanswered', (s) => terminou(s.id, 'pessoa')],
    [
      'by "Terminei", after a turn cut short',
      async (s) => {
        await responder(s.id);
        await terminou(s.id, 'pessoa');
      },
    ],
    [
      'by "Terminei", on a subject that never got its question',
      async (s) => {
        await mudarAssunto(s.id, { tipo: 'accomplishment', id: s.frete, objetivo: [], desde: 1 });
        await terminou(s.id, 'pessoa');
      },
    ],
    ['by the model', (s) => terminou(s.id, 'modelo', 'Combinado, paramos aqui.')],
    [
      'and the session closed',
      async (s) => {
        await terminou(s.id, 'pessoa');
        await mudarEstado(s.id, 'encerrado');
      },
    ],
  ])('%s: says so, writes nothing and calls no model, however many times', async (_fim, terminar) => {
    const s = await conversando();
    await terminar(s);
    const antes = await retrato(s.id);
    expect(Object.keys(antes)).toEqual(expect.arrayContaining(['plano', 'decisoes_avaliador', 'mensagens', 'eventos', 'chamadas_llm']));

    const pagina = await abrir();
    await Promise.all([abrir(), abrir()]);
    expect(texto(pagina)).toContain(PARADA);
    // The chat is what goes on by itself: it is not even on the page.
    expect(temChat(pagina)).toBe(false);
    expect(await retrato(s.id)).toEqual(antes);
    expect(modelo.chamadas).toBe(0);
  });

  it('keeps the menu, with no "Voltar", and says what is open', async () => {
    const s = await conversando();
    await terminou(s.id, 'avaliador', DESPEDIDA_DO_FIM);
    const pagina = await abrir();
    expect(pagina).toContain('clio-app');
    expect(pagina).not.toMatch(/clio-conversando|clio-voltar/);
    expect(pagina).toMatch(/<a href="\/casa\/conversa" aria-current="page">/);
    expect(pagina).toContain('/clio/clio-rosto.webp');
    expect(texto(pagina)).toContain('A conversa terminou, com 2 coisas ainda abertas. Você pode voltar a elas ou contar algo novo.');
    expect(botoes(pagina)).toEqual(['Continuar a conversa', 'Contar algo novo']);
  });

  it('counts one thing as one', async () => {
    const s = await conversando();
    await db().delete(accomplishments).where(eq(accomplishments.id, s.frete));
    await terminou(s.id, 'pessoa');
    expect(texto(await abrir())).toContain('A conversa terminou, com 1 coisa ainda aberta. Você pode voltar a ela ou contar algo novo.');
  });

  it('with nothing open, only something new can be told', async () => {
    const s = await conversando();
    await db().delete(accomplishments).where(eq(accomplishments.sessaoId, s.id));
    await terminou(s.id, 'avaliador', DESPEDIDA_DO_FIM);
    const pagina = await abrir();
    expect(texto(pagina)).toContain('A conversa terminou, sem nada em aberto. Você pode contar algo novo.');
    expect(botoes(pagina)).toEqual(['Contar algo novo']);
  });

  it('is in English too, unless the lock is off', async () => {
    const s = await conversando();
    await terminou(s.id, 'pessoa');
    emIngles();
    const pagina = await abrir();
    expect(texto(pagina)).toContain('No question waiting The interview ended with 2 things still open.');
    expect(botoes(pagina)).toEqual(['Continue the interview', 'Add something new']);
    vi.stubEnv('INGLES', '');
    expect(botoes(await abrir())).toEqual(['Continuar a conversa', 'Contar algo novo']);
  });
});

describe.skipIf(semBanco)('the buttons open it again', () => {
  it('"Continuar a conversa" asks about the first thing open, and the page stays on the question', async () => {
    const s = await conversando();
    await terminou(s.id, 'avaliador', DESPEDIDA_DO_FIM);
    expect(await botao(await abrir(), 'Continuar a conversa')()).toBe('/casa/conversa');
    expect((await estadoDoPlano(s.id))?.assunto).toMatchObject({ tipo: 'accomplishment', id: s.painel });
    expect(texto(await abrir())).not.toContain(PARADA);

    await pedir();
    for (let i = 0; i < 2; i++) {
      const pagina = await abrir();
      expect(temChat(pagina)).toBe(true);
      expect(pagina).toContain('Pergunta nova 1?');
    }
    expect(modelo.chamadas).toBe(1);
  });

  it('after "Terminei" with a question unanswered, that question is the one that comes back', async () => {
    const s = await conversando();
    await terminou(s.id, 'pessoa');
    await botao(await abrir(), 'Continuar a conversa')();
    const pagina = await abrir();
    expect(temChat(pagina)).toBe(true);
    expect(pagina).toContain(PERGUNTA);
    // It is owed nothing: no turn, and the same subject.
    await pedir();
    expect(modelo.chamadas).toBe(0);
    expect(await falas(s.id)).toEqual([PERGUNTA]);
    expect((await estadoDoPlano(s.id))?.assunto).toMatchObject({ id: s.painel, desde: 0 });
  });

  it('after "Terminei" with an answer unread, only then is it read, and the next question comes', async () => {
    const s = await conversando();
    await responder(s.id);
    await terminou(s.id, 'pessoa');
    await botao(await abrir(), 'Continuar a conversa')();
    expect(temChat(await abrir())).toBe(true);
    await pedir();
    expect(await falas(s.id)).toEqual([PERGUNTA, 'uns 40', 'Pergunta nova 1?']);
    expect(await abrir()).toContain('Pergunta nova 1?');
  });

  it.each<['modelo' | 'teto', string]>([
    ['modelo', 'Combinado, paramos aqui.'],
    ['teto', DESPEDIDA_DO_TETO],
  ])('after an end by the %s, a new question comes, not the goodbye, and what was said before it is read', async (por, despedida) => {
    const s = await conversando();
    await responder(s.id);
    await terminou(s.id, por, despedida);
    await botao(await abrir(), 'Continuar a conversa')();
    expect((await estadoDoPlano(s.id))?.assunto).toMatchObject({ id: s.painel, desde: 0 });
    await pedir();
    expect((await falas(s.id)).at(-1)).toBe('Pergunta nova 1?');
    expect(modelo.leu).toContain('uns 40');
    const pagina = await abrir();
    expect(temChat(pagina)).toBe(true);
    expect(pagina).toContain('Pergunta nova 1?');
  });

  it('when the cap ends it once more, it has ended again, until the next tap', async () => {
    const s = await conversando();
    await terminou(s.id, 'pessoa');
    await botao(await abrir(), 'Continuar a conversa')();
    await responder(s.id);
    await registrarMensagem(s.id, { papel: 'assistente', conteudo: DESPEDIDA_DO_TETO_NA_RETOMADA });
    const pagina = await abrir();
    expect(texto(pagina)).toContain(PARADA);

    await botao(pagina, 'Continuar a conversa')();
    expect(temChat(await abrir())).toBe(true);
    await pedir();
    expect((await falas(s.id)).at(-1)).toBe('Pergunta nova 1?');
  });

  it('"Contar algo novo" opens something new, with nothing open too, and the page stays on the question', async () => {
    const s = await conversando();
    await db().delete(accomplishments).where(eq(accomplishments.sessaoId, s.id));
    await terminou(s.id, 'avaliador', DESPEDIDA_DO_FIM);
    expect(await botao(await abrir(), 'Contar algo novo')()).toBe('/casa/conversa');
    expect((await estadoDoPlano(s.id))?.assunto).toMatchObject({ tipo: 'novo' });
    expect(temChat(await abrir())).toBe(true);
    await pedir();
    const pagina = await abrir();
    expect(temChat(pagina)).toBe(true);
    expect(pagina).toContain('Pergunta nova 1?');
  });

  it('"Continuar a conversa" goes back to something new that was being told, and reads its answer', async () => {
    const s = await conversando();
    await db().delete(accomplishments).where(eq(accomplishments.sessaoId, s.id));
    await mudarAssunto(s.id, { tipo: 'novo', id: 'novo1', objetivo: [], desde: 1 });
    await registrarMensagem(s.id, { papel: 'assistente', conteudo: 'O que você quer contar?' });
    await registrarMensagem(s.id, { papel: 'pessoa', conteudo: 'fiz um app de agendamento' });
    await terminou(s.id, 'pessoa');
    const pagina = await abrir();
    expect(texto(pagina)).toContain('com 1 coisa ainda aberta');
    await botao(pagina, 'Continuar a conversa')();
    expect((await estadoDoPlano(s.id))?.assunto).toMatchObject({ tipo: 'novo', id: 'novo1' });
    await pedir();
    expect(modelo.leu).toContain('fiz um app de agendamento');
  });

  it('a turn cut short after that goes on by itself', async () => {
    const s = await conversando();
    await terminou(s.id, 'pessoa');
    await botao(await abrir(), 'Continuar a conversa')();
    await responder(s.id);
    expect(temChat(await abrir())).toBe(true);
    await pedir();
    expect((await falas(s.id)).at(-1)).toBe('Pergunta nova 1?');
  });
});

/** What the interrogation can leave in the plan that is nothing to go back to. */
describe.skipIf(semBanco).each<[string, (s: Conversando) => Promise<Assunto>]>([
  ['the offer to stop', async () => ({ tipo: 'oferta', id: 'oferta', objetivo: [], desde: 0 })],
  [
    "a company's block",
    async (s) => {
      // Still owed: `retomar` would open it, but it does not count, as on the home before.
      await db().update(affiliations).set({ periodoConfirmado: false }).where(eq(affiliations.sessaoId, s.id));
      const [loja] = (await corpusDaSessao(s.id)).affiliations;
      return { tipo: 'affiliation', id: loja.id, objetivo: [], desde: 0 };
    },
  ],
  [
    'a story with its result',
    async (s) => {
      await registrarMetric(s.painel, { texto: '40 pedidos por dia', valores: [40], origem: 'afirmado' });
      return { tipo: 'accomplishment', id: s.painel, objetivo: [], desde: 0 };
    },
  ],
])('ended with %s left in the plan', (qual, assunto) => {
  /** With its last turn cut short, so a chat would go on by itself. */
  async function deixou() {
    const s = await conversando();
    await mudarAssunto(s.id, await assunto(s));
    await responder(s.id);
    return s;
  }

  it('says it ended, writes nothing, and "Continuar a conversa" asks about what is open', async () => {
    const s = await deixou();
    if (qual !== 'a story with its result') await db().delete(accomplishments).where(eq(accomplishments.id, s.painel));
    await terminou(s.id, 'pessoa');
    const antes = await retrato(s.id);
    const pagina = await abrir();
    await abrir();
    expect(texto(pagina)).toContain(`${PARADA} A conversa terminou, com 1 coisa ainda aberta.`);
    expect(temChat(pagina)).toBe(false);
    expect(await pedir()).toEqual({ status: 409, fluxo: '' });
    expect(await retrato(s.id)).toEqual(antes);

    await botao(pagina, 'Continuar a conversa')();
    expect((await estadoDoPlano(s.id))?.assunto).toMatchObject({ tipo: 'accomplishment', id: s.frete });
    await pedir();
    const depois = await abrir();
    expect(temChat(depois)).toBe(true);
    expect(depois).toContain('Pergunta nova 1?');
    expect(modelo.chamadas).toBe(1);
  });

  it('with no story open, only something new can be told', async () => {
    const s = await deixou();
    await db().delete(accomplishments).where(eq(accomplishments.id, s.frete));
    if (qual !== 'a story with its result') await db().delete(accomplishments).where(eq(accomplishments.id, s.painel));
    await terminou(s.id, 'pessoa');
    const pagina = await abrir();
    expect(texto(pagina)).toContain('A conversa terminou, sem nada em aberto.');
    expect(botoes(pagina)).toEqual(['Contar algo novo']);
    await botao(pagina, 'Contar algo novo')();
    expect((await estadoDoPlano(s.id))?.assunto).toMatchObject({ tipo: 'novo' });
    expect(temChat(await abrir())).toBe(true);
  });
});

describe.skipIf(semBanco)('a chat left open in another tab', () => {
  it.each([{ tipo: 'continuar' }, { tipo: 'continuar', deNovo: true }, { tipo: 'resposta', texto: 'uns 40' }, { tipo: 'pular' }])(
    'does not open it again once it ended: %o',
    async (pedido) => {
      const s = await conversando();
      await responder(s.id);
      await terminou(s.id, 'pessoa');
      const antes = await retrato(s.id);
      expect(await pedir(pedido)).toEqual({ status: 409, fluxo: '' });
      expect(await retrato(s.id)).toEqual(antes);
      expect(modelo.chamadas).toBe(0);
    },
  );

  it.each([{ tipo: 'continuar' }, { tipo: 'resposta', texto: 'uns 40' }, { tipo: 'pular' }])(
    'does not open it again when it ends after the route checked: %o',
    async (pedido) => {
      const s = await conversando();
      await responder(s.id);
      let antes = {};
      const r = await POST(
        quandoChecado('/casa/chat', pedido, async () => {
          await terminou(s.id, 'pessoa');
          antes = await retrato(s.id);
        }),
      );
      expect({ status: r.status, fluxo: await r.text() }).toEqual({ status: 409, fluxo: '' });
      expect(await retrato(s.id)).toEqual(antes);
      expect(modelo.chamadas).toBe(0);
    },
  );
});

describe.skipIf(semBanco)('two taps, or two tabs', () => {
  const ROTULOS = ['Continuar a conversa', 'Contar algo novo'];
  const pares = ROTULOS.flatMap((um) => ROTULOS.map((outro): [string, string] => [um, outro]));

  it.each(pares)('"%s" and "%s" at once open one subject and ask one question', async (um, outro) => {
    const s = await conversando();
    await terminou(s.id, 'avaliador', DESPEDIDA_DO_FIM);
    const [aba1, aba2] = [await abrir(), await abrir()];
    await Promise.all([botao(aba1, um)(), botao(aba2, outro)()]);
    expect(await aberturas(s.id)).toHaveLength(1);
    const { assunto } = (await estadoDoPlano(s.id))!;

    await Promise.all([pedir(), pedir()]);
    await pedir();
    expect(modelo.chamadas).toBe(1);
    expect((await mensagensDaSessao(s.id)).filter((m) => m.conteudo.startsWith('Pergunta nova'))).toHaveLength(1);
    expect((await estadoDoPlano(s.id))!.assunto).toEqual(assunto);
  });

  it.each(pares)('"%s", and "%s" in the other tab once the question was answered, keep the first', async (um, outro) => {
    const s = await conversando();
    await terminou(s.id, 'avaliador', DESPEDIDA_DO_FIM);
    const [aba1, aba2] = [await abrir(), await abrir()];
    await botao(aba1, um)();
    await pedir();
    await responder(s.id);
    const antes = await retrato(s.id);
    expect(await botao(aba2, outro)()).toBe('/casa/conversa');
    expect(await retrato(s.id)).toEqual(antes);
  });

  it.each(ROTULOS)('"%s" while the first question is written waits for it, and asks no other', async (rotulo) => {
    const s = await conversando();
    await terminou(s.id, 'avaliador', DESPEDIDA_DO_FIM);
    const [aba1, aba2] = [await abrir(), await abrir()];
    await botao(aba1, rotulo)();
    await Promise.all([pedir(), botao(aba2, rotulo)()]);
    await pedir();
    expect(modelo.chamadas).toBe(1);
    expect(await aberturas(s.id)).toHaveLength(1);
  });

  it('a tab from before the conversation opened and ended again opens nothing: it shows where it is', async () => {
    const s = await conversando();
    await terminou(s.id, 'avaliador', DESPEDIDA_DO_FIM);
    const [aba1, aba2] = [await abrir(), await abrir()];
    await botao(aba1, 'Continuar a conversa')();
    await pedir();
    await mudarAssunto(s.id, null);
    const antes = await retrato(s.id);
    await botao(aba2, 'Continuar a conversa')();
    expect(await retrato(s.id)).toEqual(antes);
  });

  it('"Continuar a conversa" does nothing to a conversation that is open', async () => {
    const s = await conversando();
    await terminou(s.id, 'avaliador', DESPEDIDA_DO_FIM);
    await paraOnde(continuarConversa(s.id, new FormData()));
    await pedir();
    const antes = await retrato(s.id);
    await paraOnde(continuarConversa(s.id, new FormData()));
    expect(await retrato(s.id)).toEqual(antes);
  });

  it('"Contar algo novo" twice on Início, which does not say what it saw, is one subject too', async () => {
    const s = await conversando();
    await terminou(s.id, 'avaliador', DESPEDIDA_DO_FIM);
    const noInicio = () => paraOnde(contarAlgo(s.id, new FormData()));
    await Promise.all([noInicio(), noInicio()]);
    await pedir();
    await noInicio();
    await pedir();
    expect(await aberturas(s.id)).toHaveLength(1);
    expect(modelo.chamadas).toBe(1);
  });

  it('on Início, something new can still be told in the middle of a conversation', async () => {
    const s = await conversando();
    await paraOnde(contarAlgo(s.id, new FormData()));
    expect((await estadoDoPlano(s.id))?.assunto).toMatchObject({ tipo: 'novo' });
    await pedir();
    await responder(s.id);
    const primeiro = (await estadoDoPlano(s.id))!.assunto!.id;
    await paraOnde(contarAlgo(s.id, new FormData()));
    expect((await estadoDoPlano(s.id))?.assunto).toMatchObject({ tipo: 'novo' });
    expect((await estadoDoPlano(s.id))!.assunto!.id).not.toBe(primeiro);
  });
});

describe.skipIf(semBanco)('with the general résumé still owed', () => {
  /** The interview ended, and there is no résumé yet. */
  async function devendo() {
    const s = await conversando();
    await responder(s.id);
    await encerrarInterrogatorio(s.id, 'pessoa');
    return s;
  }

  it.each<[string, (id: string) => Promise<unknown>]>([
    ['its header not given', async () => {}],
    ['its generation lost by the server', (id) => criarGeracao(id)],
    [
      'its generation failed',
      async (id) => {
        await criarGeracao(id);
        await db().update(geracoes).set({ erro: 'falhou' }).where(eq(geracoes.sessaoId, id));
      },
    ],
  ])('%s: explains it and leads to the résumé, with no generation, no writing and no model', async (_estado, preparar) => {
    const s = await devendo();
    await preparar(s.id);
    const antes = await retrato(s.id);
    const pagina = await abrir();
    await abrir();
    expect(texto(pagina)).toContain('Falta gerar o seu currículo');
    expect(pagina).toMatch(/<a [^>]*href="\/casa\/curriculo"[^>]*>Ir para o currículo<\/a>/);
    // Nothing reopens it yet.
    expect(botoes(pagina)).toEqual([]);
    expect(temChat(pagina)).toBe(false);
    expect(pagina).not.toContain('clio-conversando');
    expect(await retrato(s.id)).toEqual(antes);
    expect(gerarCurriculo).not.toHaveBeenCalled();
    expect(modelo.chamadas).toBe(0);
  });

  it('is in English too', async () => {
    await devendo();
    emIngles();
    const pagina = await abrir();
    expect(texto(pagina)).toContain('Your résumé comes next');
    expect(texto(pagina)).toContain('Go to the résumé');
  });
});

describe.skipIf(semBanco)("a Vaga's conversation", () => {
  it.each<[string, (s: ComVaga) => Promise<unknown>]>([
    ['never opened', async () => {}],
    ['with nothing more to ask', (s) => s.mudar(null)],
    [
      'ended before its goodbye was saved',
      async (s) => {
        await s.mudar(null);
        await s.dizer('pessoa', 'na fila de pedidos');
      },
    ],
    [
      'ended by the cap',
      async (s) => {
        await s.mudar(sobreKafka(s));
        await s.dizer('assistente', DESPEDIDA_DO_TETO_NA_RETOMADA);
      },
    ],
  ])('%s: opening it goes back to the Vaga, and neither it nor an open chat opens it', async (_fim, preparar) => {
    const s = await comVaga();
    await preparar(s);
    const antes = await retrato(s.id);
    for (let i = 0; i < 2; i++) expect(await paraOnde(s.tela())).toBe(`/casa/vagas/${s.vaga}`);
    expect(await s.pedirDaVaga()).toEqual({ status: 409, fluxo: '' });
    expect(await retrato(s.id)).toEqual(antes);
    expect(modelo.chamadas).toBe(0);
  });

  it('that ends after the route checked is not opened by a chat left open', async () => {
    const s = await comVaga();
    await s.mudar(sobreKafka(s));
    await s.dizer('assistente', 'Onde você usou Kafka?');
    let antes = {};
    const request = quandoChecado('/casa/vagas/chat', { tipo: 'resposta', texto: 'na fila de pedidos' }, async () => {
      await s.mudar(null);
      antes = await retrato(s.id);
    });
    const r = await postDaVaga(request, { params: Promise.resolve({ id: s.vaga }) });
    expect({ status: r.status, fluxo: await r.text() }).toEqual({ status: 409, fluxo: '' });
    expect(await retrato(s.id)).toEqual(antes);
    expect(modelo.chamadas).toBe(0);
  });

  it.each<[string, (s: ComVaga) => Promise<unknown>]>([
    ['never opened', async () => {}],
    [
      'ended by the cap',
      async (s) => {
        await s.mudar(sobreKafka(s));
        await s.dizer('assistente', DESPEDIDA_DO_TETO_NA_RETOMADA);
      },
    ],
  ])('%s: its button, pressed twice, opens it on one question, which stays', async (_fim, preparar) => {
    const s = await comVaga();
    await preparar(s);
    const abriu = async () => (await decisoesDaSessao(s.id, s.vaga)).filter((d) => d.decisao === 'abriu_vaga').length;
    const destinos = await Promise.all([paraOnde(conversarSobreAVaga(s.id, s.vaga)), paraOnde(conversarSobreAVaga(s.id, s.vaga))]);
    expect(destinos).toEqual(Array(2).fill(`/casa/vagas/${s.vaga}/conversa`));
    expect(await abriu()).toBe(1);

    expect(temChat(await html(await s.tela()))).toBe(true);
    await Promise.all([s.pedirDaVaga(), s.pedirDaVaga()]);
    await s.pedirDaVaga();
    expect(modelo.chamadas).toBe(1);
    const pagina = await html(await s.tela());
    expect(temChat(pagina)).toBe(true);
    expect(pagina).toContain('Pergunta nova 1?');
  });

  it('a turn cut short in the middle of it still goes on by itself', async () => {
    const s = await comVaga();
    await s.mudar(sobreKafka(s));
    await s.dizer('assistente', 'Onde você usou Kafka?');
    await s.dizer('pessoa', 'na fila de pedidos');
    expect(temChat(await html(await s.tela()))).toBe(true);
    expect((await s.pedirDaVaga()).status).toBe(200);
    expect(await html(await s.tela())).toContain('Pergunta nova 1?');
  });

  it('goes on when the general one ended, and the other way round', async () => {
    const s = await comVaga();
    await s.mudar(sobreKafka(s));
    await s.dizer('assistente', 'Onde você usou Kafka?');
    await terminou(s.id, 'pessoa');
    await s.dizer('pessoa', 'na fila de pedidos');
    expect(temChat(await html(await s.tela()))).toBe(true);
    // What is said about a Vaga does not open the general one.
    expect(texto(await abrir())).toContain(PARADA);
  });
});

describe.skipIf(semBanco)('opening a conversation that goes on', () => {
  it('a question waiting is there to be answered', async () => {
    await conversando();
    const pagina = await abrir();
    expect(temChat(pagina)).toBe(true);
    expect(pagina).toContain(PERGUNTA);
  });

  it('a turn cut short in the middle of the interview goes on by itself', async () => {
    const s = await conversando();
    await responder(s.id);
    expect(temChat(await abrir())).toBe(true);
    await pedir();
    expect((await falas(s.id)).at(-1)).toBe('Pergunta nova 1?');
  });

  it('one asked after the interview had ended is too', async () => {
    const s = await conversando();
    await terminou(s.id, 'avaliador', DESPEDIDA_DO_FIM);
    await mudarAssunto(s.id, { tipo: 'accomplishment', id: s.frete, objetivo: [], desde: 2 });
    await registrarMensagem(s.id, { papel: 'assistente', conteudo: 'E o frete, o que mudou?' });
    const pagina = await abrir();
    expect(temChat(pagina)).toBe(true);
    expect(pagina).toContain('E o frete, o que mudou?');
  });
});

describe.skipIf(semBanco)('what was written in a tab open since before it ended', () => {
  type Rota = (request: Request) => Promise<Response>;
  const daVaga =
    (s: ComVaga): Rota =>
    (request) =>
      postDaVaga(request, { params: Promise.resolve({ id: s.vaga }) });
  /** The Vaga's page, where its conversation that ended leads. */
  const telaDaVaga = (vaga: string) => PaginaDaVaga({ params: Promise.resolve({ id: vaga }), searchParams: Promise.resolve({}) });

  /** A tab with the conversation open, over the real route. */
  async function abrirAba(rota: Rota, id: string, vaga: string | null = null) {
    const mensagens = (await mensagensDaSessao(id, vaga)).map((m) => ({
      id: m.id,
      papel: m.papel === 'assistente' ? ('assistente' as const) : ('pessoa' as const),
      texto: m.conteudo,
    }));
    let tela = telaInicial({ mensagens, progresso: { fechadas: 0, total: 1, cobertura: 0 }, opcoes: [] });
    const despachar = (m: Parameters<typeof mudarTela>[1]) => {
      tela = mudarTela(tela, m);
    };
    return {
      digitar: (texto: string) => despachar({ t: 'rascunho', texto }),
      /** `cortada`: the server does its part, and the response never comes. */
      responder: (texto: string, cortada = false) =>
        fazerTurno('/casa/chat', id, { tipo: 'resposta', texto }, despachar, async (_endereco, init) => {
          const r = await rota(new Request('http://localhost/casa/chat', init));
          if (!cortada) return r;
          await r.text();
          throw new TypeError('Failed to fetch');
        }),
      /** What the open page keeps once this screen goes away. */
      deixou: (): Guardados => ({ [chaveDaConversa(id, vaga)]: deixadosNaTela(tela) }),
    };
  }

  /** A screen in a page that keeps these texts. */
  const abrirCom = (guardados: Guardados, tela: ReactNode) =>
    html(createElement(ContextoDosGuardados, { value: { guardados, mudar: () => {} } }, tela));
  /** The texts a page shows as not saved. */
  const naoSalvos = (pagina: string) => [...pagina.matchAll(/<textarea[^>]*readOnly=""[^>]*>([^<]*)<\/textarea>/g)].map((m) => m[1].trim());

  it('shows every text not saved, and no other, once the conversation ended', async () => {
    const s = await conversando();
    const aba = await abrirAba(POST, s.id);
    // Saved, though the tab does not know it.
    expect(await aba.responder('uns 40 por dia', true)).toBe('falhou');
    await terminou(s.id, 'pessoa');
    const antes = await retrato(s.id);
    const chamadas = modelo.chamadas;

    expect(await aba.responder('e no fim do ano, o dobro')).toBe('ocupado');
    aba.digitar('e ainda caía');
    const pagina = await abrirCom(aba.deixou(), await PaginaDaConversa());
    expect(texto(pagina)).toContain(PARADA);
    expect(texto(pagina)).toContain('Estes textos não foram salvos');
    expect(naoSalvos(pagina)).toEqual(['e no fim do ano, o dobro', 'e ainda caía']);
    expect(botoes(pagina)).toEqual(['Continuar a conversa', 'Contar algo novo']);

    // Neither sending nor showing it writes, calls the model or opens the conversation.
    await abrirCom(aba.deixou(), await PaginaDaConversa());
    expect(await retrato(s.id)).toEqual(antes);
    expect(modelo.chamadas).toBe(chamadas);
  });

  it('shows the refused answer even if another tab saved the same words', async () => {
    const s = await conversando();
    const aba = await abrirAba(POST, s.id);
    await registrarMensagem(s.id, { papel: 'pessoa', conteudo: 'sim' });
    await terminou(s.id, 'pessoa');
    expect(await aba.responder('sim')).toBe('ocupado');
    expect(naoSalvos(await abrirCom(aba.deixou(), await PaginaDaConversa()))).toEqual(['sim']);
  });

  it('is on the screen that waits for the first résumé, too, and in English', async () => {
    const s = await conversando();
    const aba = await abrirAba(POST, s.id);
    await encerrarInterrogatorio(s.id, 'pessoa');
    expect(await aba.responder('uns 40 por dia')).toBe('ocupado');
    emIngles();
    const pagina = await abrirCom(aba.deixou(), await PaginaDaConversa());
    expect(texto(pagina)).toContain('Your résumé comes next');
    expect(texto(pagina)).toContain('This text wasn’t saved');
    // What the person wrote is in Portuguese, whatever the interface is in (V23).
    expect(pagina).toMatch(/<textarea[^>]*lang="pt-BR"[^>]*>/);
    expect(naoSalvos(pagina)).toEqual(['uns 40 por dia']);
  });

  it("is on the Vaga's page, where its conversation that ended leads, also while its résumé is written", async () => {
    const s = await comVaga();
    await s.mudar(sobreKafka(s));
    await s.dizer('assistente', 'Onde você usou Kafka?');
    const aba = await abrirAba(daVaga(s), s.id, s.vaga);
    expect(await aba.responder('na fila de pedidos', true)).toBe('falhou');
    await s.mudar(null);
    const antes = await retrato(s.id);
    const chamadas = modelo.chamadas;

    expect(await aba.responder('e nos avisos')).toBe('ocupado');
    expect(await paraOnde(s.tela())).toBe(`/casa/vagas/${s.vaga}`);
    const pagina = await abrirCom(aba.deixou(), await telaDaVaga(s.vaga));
    expect(texto(pagina)).toContain('Este texto não foi salvo');
    expect(naoSalvos(pagina)).toEqual(['e nos avisos']);
    expect(await retrato(s.id)).toEqual(antes);
    expect(modelo.chamadas).toBe(chamadas);

    await criarGeracao(s.id, s.vaga);
    expect(naoSalvos(await abrirCom(aba.deixou(), await telaDaVaga(s.vaga)))).toEqual(['e nos avisos']);
  });

  it("is never on another conversation's screen, nor on another account's", async () => {
    const s = await comVaga();
    await s.mudar(null);
    await terminou(s.id, 'pessoa');
    const escrito = 'só nesta conversa';
    const textos = [{ texto: escrito, salvoCom: 1 }];
    const geral: Guardados = { [chaveDaConversa(s.id)]: textos };
    const vaga: Guardados = { [chaveDaConversa(s.id, s.vaga)]: textos };
    expect(naoSalvos(await abrirCom(geral, await PaginaDaConversa()))).toEqual([escrito]);
    expect(naoSalvos(await abrirCom(vaga, await telaDaVaga(s.vaga)))).toEqual([escrito]);
    expect(await abrirCom(geral, await telaDaVaga(s.vaga))).not.toContain(escrito);
    expect(await abrirCom(vaga, await PaginaDaConversa())).not.toContain(escrito);

    const outra = await conversando();
    const aberta = await abrirCom({ ...geral, ...vaga }, await PaginaDaConversa());
    await terminou(outra.id, 'pessoa');
    const parada = await abrirCom({ ...geral, ...vaga }, await PaginaDaConversa());
    expect([temChat(aberta), texto(parada).includes(PARADA)]).toEqual([true, true]);
    expect(aberta + parada).not.toContain(escrito);
  });

  it('stays after a button opens the conversation again, above the field and not in it', async () => {
    const s = await conversando();
    const aba = await abrirAba(POST, s.id);
    await terminou(s.id, 'pessoa');
    expect(await aba.responder('uns 40 por dia')).toBe('ocupado');
    await botao(await abrir(), 'Continuar a conversa')();
    const antes = await retrato(s.id);
    const pagina = await abrirCom(aba.deixou(), await PaginaDaConversa());
    expect(temChat(pagina)).toBe(true);
    expect(naoSalvos(pagina)).toEqual(['uns 40 por dia']);
    expect(pagina).toMatch(/<textarea name="resposta"[^>]*><\/textarea>/);
    // The browser does not keep what is typed there with the tab's history.
    expect(pagina).toMatch(/<textarea name="resposta"[^>]*autoComplete="off"/);
    expect(await retrato(s.id)).toEqual(antes);
    expect(modelo.chamadas).toBe(0);
  });

  it('has its own buttons to copy and to discard, is announced, and is in no form', async () => {
    const s = await conversando();
    await terminou(s.id, 'pessoa');
    const textos = ['um', 'dois'].map((t) => ({ texto: t, salvoCom: 1 }));
    const pagina = await abrirCom({ [chaveDaConversa(s.id)]: textos }, await PaginaDaConversa());
    const aviso = /<main[\s\S]*?Nenhuma pergunta esperando/.exec(pagina)![0];
    expect([...aviso.matchAll(/<button type="button"[^>]*aria-label="([^"]+)"/g)].map((m) => m[1])).toEqual([
      'Copiar o texto 1',
      'Descartar o texto 1',
      'Copiar o texto 2',
      'Descartar o texto 2',
    ]);
    expect(aviso).toContain('role="alert"');
    expect(aviso).toContain('role="status"');
    expect(aviso).not.toContain('<form');
    for (const [campo] of aviso.matchAll(/<textarea[^>]*>/g)) {
      // Otherwise, the browser keeps what a field has with the tab's history.
      expect(campo).toContain('autoComplete="off"');
      expect(campo).not.toContain('name=');
    }
  });
});
