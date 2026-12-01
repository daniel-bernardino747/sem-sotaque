// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';

import { ESTADOS_SESSAO, type EstadoSessao } from '@/db/schema';

import { proximoPasso } from './proximo-passo';

/** By state: Vagas closed and nothing open, closed and something open, open and nothing open, open and something open. */
const TABELA: Record<EstadoSessao, [string, string, string, string]> = {
  novo: ['comecar', 'comecar', 'comecar', 'comecar'],
  consentiu: ['comecar', 'comecar', 'comecar', 'comecar'],
  // Until the interview ends, it can always go on.
  importou: ['continuar', 'continuar', 'vaga + continuar', 'vaga + continuar'],
  interrogando: ['continuar', 'continuar', 'vaga + continuar', 'vaga + continuar'],
  // The first résumé is owed before the conversation opens again.
  gerando: ['curriculo', 'curriculo', 'curriculo + vaga', 'curriculo + vaga'],
  pronto: ['curriculo', 'curriculo + continuar', 'vaga', 'vaga + continuar'],
  encerrado: ['curriculo', 'curriculo + continuar', 'vaga', 'vaga + continuar'],
};

const CASOS = [
  { vagasAbertas: false, emAberto: false },
  { vagasAbertas: false, emAberto: true },
  { vagasAbertas: true, emAberto: false },
  { vagasAbertas: true, emAberto: true },
];

describe('the next step (V2)', () => {
  it.each(ESTADOS_SESSAO.flatMap((estado) => CASOS.map((caso, i) => ({ estado, ...caso, esperado: TABELA[estado][i] }))))(
    '$estado, Vagas open: $vagasAbertas, something open: $emAberto → $esperado',
    ({ esperado, ...situacao }) => {
      const { passo, tambem } = proximoPasso(situacao);
      expect(tambem ? `${passo} + ${tambem}` : passo).toBe(esperado);
    },
  );
});
