// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { aindaNaoSalvos, deixadosNaTela, falasSalvas, mudarGuardados, type Guardados } from './nao-enviados';
import { mudarTela, telaInicial, type Mudanca, type Tela } from './turno-na-tela';

const PROGRESSO = { fechadas: 0, total: 1, cobertura: 0 };
const pergunta = { id: 'p', papel: 'assistente' as const, texto: 'Quantos pedidos por dia?' };

/** The screen of a tab with a question waiting and what the person had said, after these changes. */
const aba = (ditas: string[], mudancas: Mudanca[]): Tela =>
  mudancas.reduce(
    mudarTela,
    telaInicial({
      mensagens: [...ditas.map((texto, i) => ({ id: `d${i}`, papel: 'pessoa' as const, texto })), pergunta],
      progresso: PROGRESSO,
      opcoes: [],
    }),
  );
const responde = (texto: string, fim: 'ocupado' | 'falhou' | 'respondeu'): Mudanca[] => [
  { t: 'enviou', pedido: { tipo: 'resposta', texto } },
  { t: 'parou', pedido: { tipo: 'resposta', texto }, fim },
];
/** What is shown as not saved, once the database has `salvas`. */
const mostrados = (tela: Tela, salvas: string[]) => aindaNaoSalvos(deixadosNaTela(tela), salvas).map((n) => n.texto);

describe('what a tab leaves behind when the conversation ends elsewhere', () => {
  it('has the refused answer, and neither what was saved before nor the questions', () => {
    expect(mostrados(aba(['uns 30'], responde('uns 40', 'ocupado')), ['uns 30'])).toEqual(['uns 40']);
  });

  it('has all of them: the one that never arrived, the refused one and what was being typed', () => {
    const tela = aba([], [...responde('a primeira', 'falhou'), ...responde('a segunda', 'ocupado'), { t: 'rascunho', texto: ' e mais ' }]);
    expect(mostrados(tela, [])).toEqual(['a primeira', 'a segunda', 'e mais']);
  });

  it('does not have an answer that was saved with its response lost', () => {
    const tela = aba([], [...responde('a salva', 'falhou'), ...responde('a recusada', 'ocupado')]);
    expect(mostrados(tela, ['a salva'])).toEqual(['a recusada']);
  });

  it('compares each with its own words, which may repeat', () => {
    expect(mostrados(aba(['não sei'], responde('não sei', 'falhou')), ['não sei'])).toEqual(['não sei']);
    expect(mostrados(aba(['não sei'], responde('não sei', 'falhou')), ['não sei', 'não sei'])).toEqual([]);
    const duas = aba([], [...responde('não sei', 'falhou'), ...responde('não sei', 'falhou')]);
    expect(mostrados(duas, [])).toEqual(['não sei', 'não sei']);
    expect(mostrados(duas, ['não sei'])).toEqual(['não sei']);
  });

  it('has a refused answer even if the same words were saved from another tab: a 409 saves nothing', () => {
    const tela = aba([], [...responde('sim', 'ocupado'), { t: 'rascunho', texto: 'não' }]);
    expect(mostrados(tela, ['sim', 'não'])).toEqual(['sim', 'não']);
  });

  it('has nothing without a text in doubt', () => {
    expect(deixadosNaTela(aba(['uns 30'], [{ t: 'rascunho', texto: '  ' }]))).toEqual([]);
    expect(deixadosNaTela(aba([], responde('uns 40', 'respondeu')))).toEqual([]);
  });
});

describe('a refused answer in a conversation that goes on', () => {
  it('goes back to the field, even if the same words were saved from another tab', () => {
    const salvas = [{ id: 's', papel: 'pessoa' as const, texto: 'sim' }, pergunta];
    const tela = aba([], responde('sim', 'ocupado'));
    expect(mudarTela(tela, { t: 'salvas', mensagens: salvas, progresso: PROGRESSO, opcoes: [] })).toMatchObject({
      mensagens: salvas,
      rascunho: 'sim',
      recusada: null,
    });
  });
});

describe('what the screen of an open conversation knows was saved', () => {
  it('is what the person said, less the answers in doubt', () => {
    expect(falasSalvas(aba(['uns 30'], responde('uns 40', 'respondeu')))).toEqual(['uns 30', 'uns 40']);
    expect(falasSalvas(aba(['uns 30'], responde('uns 30', 'ocupado')))).toEqual(['uns 30']);
  });
});

describe('the texts the open page keeps', () => {
  const [a, b] = deixadosNaTela(aba([], [...responde('a', 'falhou'), ...responde('b', 'ocupado')]));
  const guardar = (...mudancas: Parameters<typeof mudarGuardados>[1][]): Guardados => mudancas.reduce(mudarGuardados, {});

  it('stay with their own conversation', () => {
    expect(guardar({ t: 'deixou', conversa: 'geral', textos: [a] }, { t: 'deixou', conversa: 'vaga', textos: [b] })).toEqual({
      geral: [a],
      vaga: [b],
    });
  });

  it('add up, the same words too', () => {
    const sim = () => deixadosNaTela(aba([], responde('sim', 'ocupado')));
    const { geral } = guardar({ t: 'deixou', conversa: 'geral', textos: sim() }, { t: 'deixou', conversa: 'geral', textos: sim() });
    expect(geral.map((n) => n.texto)).toEqual(['sim', 'sim']);
  });

  it('are no longer shown once the person sends the same words, counted from when they were first shown', () => {
    const sim = () => deixadosNaTela(aba([], responde('sim', 'ocupado')));
    const { geral } = guardar(
      { t: 'deixou', conversa: 'geral', textos: [...sim(), ...sim()] },
      { t: 'conferiu', conversa: 'geral', salvas: ['sim'] },
      { t: 'conferiu', conversa: 'geral', salvas: ['sim', 'sim'] },
    );
    const quantos = (...salvas: string[]) => aindaNaoSalvos(geral, salvas).length;
    expect([quantos('sim'), quantos('sim', 'sim'), quantos('sim', 'sim', 'sim')]).toEqual([2, 1, 0]);
  });

  it('are discarded one at a time, and all at once when the page is left', () => {
    const tudo = { t: 'deixou' as const, conversa: 'geral', textos: [a, b] };
    expect(guardar(tudo, { t: 'descartou', conversa: 'geral', texto: a })).toEqual({ geral: [b] });
    expect(guardar(tudo, { t: 'saiu' })).toEqual({});
  });
});

describe('where the texts may be', () => {
  const codigo = (arquivo: string) =>
    readFileSync(path.join(__dirname, arquivo), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '');

  // What a browser would keep or send is checked there; this says no file that has them even reaches for it.
  it.each(['nao-enviados.ts', 'memoria-dos-guardados.tsx', 'aviso-nao-enviados.tsx', 'nao-enviados-da-conversa.tsx', '../layout.tsx', 'chat.tsx', 'turno-na-tela.ts'])(
    '%s has no way to the storage, a cookie, the address or a log',
    (arquivo) => {
      expect(codigo(arquivo)).not.toMatch(
        /\b(localStorage|sessionStorage|indexedDB|caches|cookies?|cookieStore|history|location|searchParams|console|sendBeacon|BroadcastChannel|registrarErro|anotarAtrito)\b/,
      );
    },
  );

  it('nothing that keeps or shows them asks the server for anything, nor opens the conversation', () => {
    for (const arquivo of ['nao-enviados.ts', 'memoria-dos-guardados.tsx', 'aviso-nao-enviados.tsx', '../layout.tsx']) {
      expect(codigo(arquivo)).not.toMatch(/\bfetch|fazerTurno\(|acoes|useRouter|<form|type="submit"/);
    }
  });
});
