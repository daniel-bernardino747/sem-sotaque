// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';

import { ESTADOS_SESSAO } from '@/db/schema';

import { antesDaCasa } from './tela';

describe('antesDaCasa', () => {
  const v2 = { textoConsentimentoVersao: 'v2', recusouAvaliadorEm: null };

  it('asks for consent first, and nothing else once it is given: the rest is decided by route', () => {
    expect(Object.fromEntries(ESTADOS_SESSAO.map((e) => [e, antesDaCasa({ estado: e, ...v2 })]))).toEqual({
      novo: 'consentimento',
      consentiu: null,
      importou: null,
      interrogando: null,
      gerando: null,
      pronto: null,
      encerrado: null,
    });
  });

  it('asks who subscribed after the free round for the whole consent, wherever the round stopped', () => {
    for (const estado of ['consentiu', 'interrogando', 'pronto'] as const) {
      expect(antesDaCasa({ estado, textoConsentimentoVersao: 'rodada-v1', recusouAvaliadorEm: null })).toBe('consentimento_completo');
    }
  });

  it('shows consent v2 again to a v1 session in the middle of the interrogation, once', () => {
    const v1 = { estado: 'interrogando' as const, textoConsentimentoVersao: 'v1', recusouAvaliadorEm: null };
    expect(antesDaCasa(v1)).toBe('reconsentimento');
    expect(antesDaCasa({ ...v1, recusouAvaliadorEm: new Date() })).toBeNull();
    expect(antesDaCasa({ ...v1, estado: 'gerando' })).toBeNull();
  });

  it('asks the same of a version in English', () => {
    for (const texto of ['v1', 'v2', 'v3', 'v4', 'rodada-v1', 'vagas-v1', 'vagas-v2']) {
      for (const recusouAvaliadorEm of [null, new Date()]) {
        for (const estado of ESTADOS_SESSAO) {
          const pede = (versao: string) => antesDaCasa({ estado, textoConsentimentoVersao: versao, recusouAvaliadorEm });
          expect([texto, estado, pede(`${texto}-en`)]).toEqual([texto, estado, pede(texto)]);
        }
      }
    }
    expect(antesDaCasa({ estado: 'interrogando', textoConsentimentoVersao: 'v1-en', recusouAvaliadorEm: null })).toBe('reconsentimento');
    expect(antesDaCasa({ estado: 'pronto', textoConsentimentoVersao: 'rodada-v1-en', recusouAvaliadorEm: null })).toBe('consentimento_completo');
  });
});
