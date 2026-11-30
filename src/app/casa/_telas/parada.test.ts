// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { randomUUID } from 'node:crypto';

import type Anthropic from '@anthropic-ai/sdk';
import { eq, sql } from 'drizzle-orm';
import { prerender } from 'react-dom/static';
import { afterAll, afterEach, beforeEach, describe, expect, inject, it, vi } from 'vitest';

import { planoVazio, type Assunto } from '@/avaliador';
import { assinarConta } from '@/assinatura/falso';
import {
  corpusDaSessao,
  criarGeracao,
  entrar,
  gravarImportacao,
  gravarPlano,
  iniciarInterrogatorio,
  registrarConsentimento,
  registrarMensagem,
  sessaoDaConta,
} from '@/db';
import { db, fecharDb } from '@/db/client';
import { accomplishments, affiliations, geracoes, sessoes, type EstadoSessao } from '@/db/schema';
import { criarClienteLlm, type SdkMinimo } from '@/llm/cliente';
import { MODELO_PADRAO } from '@/llm/precos';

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
const modelo = vi.hoisted(() => ({ chamadas: 0 }));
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
        stream() {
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

const { COOKIE_CONTA } = await import('@/conta/acesso');
const { COOKIE_LINGUA } = await import('@/lingua/servidor');
const { DESPEDIDA_DO_FIM, encerrarInterrogatorio } = await import('@/interrogatorio/turno');
const { default: PaginaDaConversa } = await import('../conversa/page');

const semBanco = !inject('bancoDisponivel');
afterAll(fecharDb);
beforeEach(() => {
  navegador.clear();
  modelo.chamadas = 0;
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
  return { id, painel: painel.id, frete: frete.id };
}
type Conversando = Awaited<ReturnType<typeof conversando>>;

const mudarAssunto = (id: string, assunto: Assunto | null) => gravarPlano(id, { ...planoVazio(), assunto });
const mudarEstado = (id: string, estado: EstadoSessao) => db().update(sessoes).set({ estado }).where(eq(sessoes.id, id));
const responder = (id: string) => registrarMensagem(id, { papel: 'pessoa', conteudo: 'uns 40' });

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

describe.skipIf(semBanco)('opening a conversation that goes on', () => {
  it('a question waiting is there to be answered', async () => {
    await conversando();
    const pagina = await abrir();
    expect(temChat(pagina)).toBe(true);
    expect(pagina).toContain(PERGUNTA);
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
