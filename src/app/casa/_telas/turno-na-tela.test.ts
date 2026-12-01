// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type Anthropic from '@anthropic-ai/sdk';
import { afterAll, beforeEach, describe, expect, inject, it, vi } from 'vitest';

import type { Classificador } from '@/avaliador/jev';
import {
  corpusDaSessao,
  criarTester,
  gravarImportacao,
  iniciarInterrogatorio,
  mensagensDaSessao,
  registrarConsentimento,
  registrarMetric,
} from '@/db';
import { fecharDb } from '@/db/client';
import { emSerie } from '@/interrogatorio/trava';
import { criarClienteLlm, type SdkMinimo } from '@/llm/cliente';
import { MODELO_PADRAO } from '@/llm/precos';

type Bloco = Anthropic.Beta.BetaContentBlock;

/** One answer of the fake model: the pieces it streams, then a tool call or a failure. */
interface Fala {
  pedacos?: string[];
  ferramenta?: { name: string; input: unknown };
  cai?: boolean;
}

// The real turn, with a model and an evaluator that never leave this process: no key is needed.
const falso = vi.hoisted(() => ({ roteiro: [] as Fala[], decisao: 'continue' as 'continue' | 'move_on' }));
vi.mock('@/interrogatorio/turno', async (original) => {
  const real = await original<typeof import('@/interrogatorio/turno')>();
  const cliente = criarClienteLlm({ sdk: sdkFalso(), registrar: async () => {} });
  const turno: typeof real.turno = (id, entrada, opcoes) =>
    real.turno(id, entrada, { ...opcoes, cliente, avaliador: { classificador: classificadorFalso() } });
  return { ...real, turno };
});

function sdkFalso(): SdkMinimo {
  return {
    beta: {
      messages: {
        stream() {
          const fala = falso.roteiro.shift();
          if (!fala) throw new Error('no scripted reply left');
          const pedacos = fala.pedacos ?? [];
          const ouvintes: ((d: string) => void)[] = [];
          return {
            on(_e: 'text', o: (d: string) => void) {
              ouvintes.push(o);
              return this;
            },
            async finalMessage() {
              for (const p of pedacos) ouvintes.forEach((o) => o(p));
              if (fala.cai) throw new Error('the model went away');
              const content: Bloco[] = [];
              if (pedacos.length) content.push({ type: 'text', text: pedacos.join(''), citations: null } as Bloco);
              if (fala.ferramenta) content.push({ type: 'tool_use', id: 'toolu_1', ...fala.ferramenta } as Bloco);
              return {
                id: 'msg_1',
                type: 'message',
                role: 'assistant',
                model: MODELO_PADRAO,
                content,
                stop_reason: fala.ferramenta ? 'tool_use' : 'end_turn',
                stop_sequence: null,
                usage: { input_tokens: 1, output_tokens: 1, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 },
              } as Anthropic.Beta.BetaMessage;
            },
          };
        },
      },
    },
  };
}

function classificadorFalso(): Classificador {
  return {
    async classificar(p) {
      const responder = (nome: string, tipo: string) => {
        if (tipo === 'score') {
          // The record of the old system ("legado") is the weak one.
          const itens = (p.state as { items?: { id: string }[] }).items;
          const dele = JSON.stringify(itens?.find((i) => `strength_${i.id}` === nome) ?? p.state);
          return { type: 'score', score: dele.includes('legado') ? 0 : 2 };
        }
        if (tipo === 'choice') return { type: 'choice', choice: nome === 'decision' ? falso.decisao : 'none' };
        return { type: 'noul', noul: 0.1 };
      };
      return Object.fromEntries(Object.entries(p.questions).map(([n, q]) => [n, responder(n, q.type)])) as never;
    },
  };
}

const { turnoEmFluxo } = await import('../_chat');
const { OFERTA_DE_FIM } = await import('@/interrogatorio/turno');
const { fazerTurno, mudarTela, perguntaAtual, telaInicial } = await import('./turno-na-tela');
type Pedido = Parameters<typeof fazerTurno>[1];
type Mudanca = Parameters<typeof mudarTela>[1];

const semBanco = !inject('bancoDisponivel');
afterAll(fecharDb);
beforeEach(() => {
  falso.roteiro = [];
  falso.decisao = 'continue';
  // The failures on purpose are logged by the server.
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

/** An invented person, with three records and nothing asked yet. */
async function sessaoInventada() {
  const { sessao } = await criarTester({ apelido: 'Persona', origem: 'teste' });
  await registrarConsentimento(sessao.id, 'v2');
  const enunciados = ['Fiz o painel de pedidos', 'Integrei o frete', 'Migrei o legado'];
  await gravarImportacao(sessao.id, {
    formato: 'texto',
    textoExtraido: ['Loja Inventada — Dev — 2019 – 2021', ...enunciados.map((e) => `- ${e}`)].join('\n'),
    corpus: {
      affiliations: [{ ref: 'a1', organizacao: 'Loja Inventada', cargo: 'Dev', periodoOriginal: '2019 – 2021', stack: [] }],
      accomplishments: enunciados.map((enunciado, i) => ({ ref: `c${i}`, affiliationRef: 'a1', tipo: 'engineering', enunciado })),
      linhas: enunciados.map((texto, i) => ({ texto, affiliationRef: 'a1', accomplishmentRefs: [`c${i}`] })),
    },
  });
  await iniciarInterrogatorio(sessao.id);
  return sessao.id;
}

/** What the page reads from the database. */
const salvas = async (sessaoId: string) =>
  (await mensagensDaSessao(sessaoId))
    .filter((m) => m.papel !== 'sistema')
    .map((m) => ({ id: m.id, papel: m.papel === 'assistente' ? ('assistente' as const) : ('pessoa' as const), texto: m.conteudo }));

/** How a request goes between the tab and the server. */
type Rede = (servidor: () => Promise<Response>) => Promise<Response>;
const semRede: Rede = () => Promise.reject(new TypeError('Failed to fetch'));
/** Only the first lines arrive, though the server finishes the turn. */
const cortada =
  (linhas: number): Rede =>
  async (servidor) => {
    const recebidas = (await (await servidor()).text()).split('\n').slice(0, linhas);
    return new Response(recebidas.map((l) => `${l}\n`).join(''));
  };

/** The screen of one tab, over the real stream of the turn. */
function abrirAba(sessaoId: string) {
  let tela = telaInicial({ mensagens: [], progresso: { fechadas: 0, total: 0, cobertura: 0 }, opcoes: [] });
  const escrito: (string | null)[] = [];
  const despachar = (m: Mudanca) => {
    tela = mudarTela(tela, m);
    escrito.push(tela.escrevendo);
  };
  return {
    agora: () => tela,
    textos: () => tela.mensagens.map((m) => m.texto),
    /** What was being written, after each change. */
    escrito,
    digitar: (texto: string) => despachar({ t: 'rascunho', texto }),
    fazer: (pedido: Pedido, rede: Rede = (servidor) => servidor()) =>
      fazerTurno('/casa/chat', pedido, despachar, (_endereco, init) =>
        rede(() => turnoEmFluxo(new Request('http://localhost/casa/chat', init), sessaoId)),
      ),
    reler: async () => despachar({ t: 'salvas', mensagens: await salvas(sessaoId), progresso: tela.progresso, opcoes: [] }),
  };
}

describe.skipIf(semBanco)('a turn on the screen, over the real stream and a fake model', () => {
  it('goes from the first question to the offer to stop, showing what was saved', async () => {
    const id = await sessaoInventada();
    const aba = abrirAba(id);
    falso.roteiro = [{ pedacos: ['O painel ', 'mostrava o quê?'] }];
    expect(await aba.fazer({ tipo: 'continuar' })).toBe('respondeu');
    expect(aba.escrito.slice(0, 3)).toEqual(['', 'O painel ', 'O painel mostrava o quê?']);
    expect(aba.agora().escrevendo).toBeNull();

    // Another record already has its result: one more passes the threshold.
    const outro = (await corpusDaSessao(id)).accomplishments[1];
    await registrarMetric(outro.id, { texto: 'o frete parou de falhar', valores: [], origem: 'qualitativo' });
    falso.decisao = 'move_on';
    falso.roteiro = [
      { ferramenta: { name: 'registrar_metric', input: { texto: '40 pedidos por dia', valores: [40], origem: 'afirmado', ancora: null } } },
    ];
    aba.digitar('uns 40 por dia');
    expect(await aba.fazer({ tipo: 'resposta', texto: 'uns 40 por dia' })).toBe('respondeu');

    expect(aba.textos()).toEqual(['O painel mostrava o quê?', 'uns 40 por dia', OFERTA_DE_FIM]);
    expect(aba.textos()).toEqual((await salvas(id)).map((m) => m.texto));
    expect(aba.agora()).toMatchObject({ erro: false, encerrado: false, rascunho: '' });
    expect(aba.agora().progresso.cobertura).toBeGreaterThan(0);
    const [opcao, ...resto] = aba.agora().opcoes;
    expect([opcao.rotulo, resto]).toEqual(['Migrei o legado (Loja Inventada)', []]);

    // Going back to a pending subject reads as what the person said.
    falso.roteiro = [{ pedacos: ['O que o legado travava?'] }];
    await aba.fazer({ tipo: 'escolher', id: opcao.id });
    expect(aba.textos().slice(-2)).toEqual([opcao.rotulo, 'O que o legado travava?']);
    expect(aba.agora().opcoes).toEqual([]);
    expect(aba.textos()).toEqual((await salvas(id)).map((m) => m.texto));
  });

  it('with a turn running, is the 409 of always: nothing is saved, and the answer goes back to the field', async () => {
    const id = await sessaoInventada();
    const aba = abrirAba(id);
    let soltar = () => {};
    const outroTurno = emSerie(id, () => new Promise<void>((r) => (soltar = r)));
    expect(await aba.fazer({ tipo: 'resposta', texto: 'demorava' })).toBe('ocupado');
    // Until the page reads what is saved, the turn is still on: nothing else is sent.
    expect(aba.agora()).toMatchObject({ reler: 'ocupado', escrevendo: '' });
    soltar();
    await outroTurno;
    expect(await salvas(id)).toEqual([]);
    await aba.reler();
    expect(aba.agora()).toMatchObject({ reler: null, escrevendo: null, mensagens: [], rascunho: 'demorava' });
  });

  it('when the check that it ended fails, the answer still comes, as the error of always', async () => {
    const pedido = new Request('http://localhost/casa/chat', { method: 'POST', body: '{"tipo":"continuar"}' });
    // Not an id, so the database refuses to read the session.
    const r = await turnoEmFluxo(pedido, 'nao-e-um-id');
    expect(r.status).toBe(200);
    expect((await r.text()).trim().split('\n').map((l) => JSON.parse(l).t)).toEqual(['erro']);
  });

  it('a failure halfway keeps what was read, and trying again puts the whole question in its place', async () => {
    const id = await sessaoInventada();
    const aba = abrirAba(id);
    falso.roteiro = [{ pedacos: ['Qual era o problema?'] }];
    await aba.fazer({ tipo: 'continuar' });

    falso.roteiro = [{ pedacos: ['E quantos '], cai: true }];
    expect(await aba.fazer({ tipo: 'resposta', texto: 'demorava' })).toBe('falhou');
    expect(aba.agora()).toMatchObject({ erro: true, escrevendo: null });
    expect(aba.textos().at(-1)).toMatch(/^E quantos/);
    // Half a question is neither set apart nor announced.
    expect(perguntaAtual(aba.agora())).toBeNull();

    falso.roteiro = [{ pedacos: ['E quantos pedidos por dia?'] }];
    expect(await aba.fazer({ tipo: 'continuar', deNovo: true })).toBe('respondeu');
    expect(aba.agora().erro).toBe(false);
    expect(perguntaAtual(aba.agora())?.texto).toBe('E quantos pedidos por dia?');
    expect(aba.textos()).toEqual(['Qual era o problema?', 'demorava', 'E quantos pedidos por dia?']);
    expect(aba.textos()).toEqual((await salvas(id)).map((m) => m.texto));
  });

  it('a connection cut after the question was saved is an error, and the saved question comes whole and once', async () => {
    const id = await sessaoInventada();
    const aba = abrirAba(id);
    falso.roteiro = [{ pedacos: ['Qual era ', 'o problema?'] }];
    expect(await aba.fazer({ tipo: 'continuar' }, cortada(1))).toBe('falhou');
    expect(aba.textos()).toEqual(['Qual era']);

    expect(await aba.fazer({ tipo: 'continuar', deNovo: true })).toBe('nada');
    expect(perguntaAtual(aba.agora())).toBeNull();
    expect(aba.agora().reler).toBe('nada');
    await aba.reler();
    expect(aba.textos()).toEqual(['Qual era o problema?']);
    expect(aba.agora().erro).toBe(false);
  });

  it('an answer that never reached the server goes back to the field, before what is being typed', async () => {
    const id = await sessaoInventada();
    const aba = abrirAba(id);
    falso.roteiro = [{ pedacos: ['Qual era o problema?'] }];
    await aba.fazer({ tipo: 'continuar' });

    expect(await aba.fazer({ tipo: 'resposta', texto: 'demorava' }, semRede)).toBe('falhou');
    expect(await aba.fazer({ tipo: 'continuar', deNovo: true }, semRede)).toBe('falhou');
    aba.digitar('e caía');
    expect(await aba.fazer({ tipo: 'continuar', deNovo: true })).toBe('nada');
    await aba.reler();
    expect(aba.textos()).toEqual(['Qual era o problema?']);
    expect(aba.agora().rascunho).toBe('demorava\n\ne caía');
  });

  it('an answer that did reach it, with the response lost, is not sent back to the field', async () => {
    const id = await sessaoInventada();
    const aba = abrirAba(id);
    falso.roteiro = [{ pedacos: ['Qual era o problema?'] }, { pedacos: ['Quantas vezes por dia?'] }];
    await aba.fazer({ tipo: 'continuar' });
    expect(await aba.fazer({ tipo: 'resposta', texto: 'demorava' }, cortada(0))).toBe('falhou');
    expect(await aba.fazer({ tipo: 'continuar', deNovo: true })).toBe('nada');
    await aba.reler();
    expect(aba.textos()).toEqual(['Qual era o problema?', 'demorava', 'Quantas vezes por dia?']);
    expect(aba.agora().rascunho).toBe('');
  });

  it.each([
    ['skipping', { tipo: 'pular' }],
    ['another answer', { tipo: 'resposta', texto: 'eram muitos' }],
  ] as [string, Pedido][])('an answer that never reached it is not forgotten by %s', async (_como, pedido) => {
    const id = await sessaoInventada();
    const aba = abrirAba(id);
    falso.roteiro = [{ pedacos: ['Qual era o problema?'] }];
    await aba.fazer({ tipo: 'continuar' });
    await aba.fazer({ tipo: 'resposta', texto: 'a que se perdeu' }, semRede);

    falso.roteiro = [{ pedacos: ['E depois?'] }, { pedacos: ['E depois?'] }];
    expect(await aba.fazer(pedido)).toBe('respondeu');
    expect(aba.agora().reler).toBe('nada');
    await aba.reler();
    expect(aba.agora()).toMatchObject({ rascunho: 'a que se perdeu', reler: null });
    expect(aba.textos()).toEqual((await salvas(id)).map((m) => m.texto));
  });

  it('when one answer was saved and the next was not, only the one that was not goes back to the field', async () => {
    const id = await sessaoInventada();
    const aba = abrirAba(id);
    falso.roteiro = [{ pedacos: ['Qual era o problema?'] }];
    await aba.fazer({ tipo: 'continuar' });
    falso.roteiro = [{ pedacos: ['E '], cai: true }];
    await aba.fazer({ tipo: 'resposta', texto: 'a salva' });
    await aba.fazer({ tipo: 'resposta', texto: 'a que se perdeu' }, semRede);

    falso.roteiro = [{ pedacos: ['E depois?'] }];
    expect(await aba.fazer({ tipo: 'continuar', deNovo: true })).toBe('respondeu');
    await aba.reler();
    expect(aba.agora().rascunho).toBe('a que se perdeu');
    expect(aba.textos()).toEqual(['Qual era o problema?', 'a salva', 'E depois?']);
  });

  it('an earlier loss does not send a saved answer back to the field', async () => {
    const id = await sessaoInventada();
    const aba = abrirAba(id);
    falso.roteiro = [{ pedacos: ['Qual era o problema?'] }, { pedacos: ['E depois?'] }];
    await aba.fazer({ tipo: 'continuar' });
    await aba.fazer({ tipo: 'resposta', texto: 'a que se perdeu' }, semRede);
    await aba.fazer({ tipo: 'resposta', texto: 'a salva' }, cortada(0));

    expect(await aba.fazer({ tipo: 'continuar', deNovo: true })).toBe('nada');
    await aba.reler();
    expect(aba.agora().rascunho).toBe('a que se perdeu');
    expect(aba.textos()).toEqual(['Qual era o problema?', 'a salva', 'E depois?']);
  });

  it('a turn with nothing in doubt does not read the page again', async () => {
    const aba = abrirAba(await sessaoInventada());
    falso.roteiro = [{ pedacos: ['Qual era o problema?'] }, { pedacos: ['E depois?'] }];
    await aba.fazer({ tipo: 'continuar' });
    await aba.fazer({ tipo: 'resposta', texto: 'demorava' });
    expect(aba.agora()).toMatchObject({ reler: null, semSinal: [] });
  });
});
