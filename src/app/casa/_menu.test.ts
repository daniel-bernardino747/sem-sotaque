// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { CAMINHO, ITENS_DO_MENU, mostraMenu } from './_menu';

const sessao = { estado: 'pronto', textoConsentimentoVersao: 'v4', recusouAvaliadorEm: null } as const;

describe('when the menu shows (V7)', () => {
  it('shows with access and the consent given', () => {
    expect(mostraMenu({ acesso: true, sessao })).toBe(true);
  });

  it.each([
    ['signed out', null],
    ['with the data erased', { acesso: true, sessao: null }],
    ['without a subscription', { acesso: false, sessao }],
    ['at the consent', { acesso: true, sessao: { ...sessao, estado: 'novo', textoConsentimentoVersao: null } }],
    ['owing the whole consent', { acesso: true, sessao: { ...sessao, textoConsentimentoVersao: 'rodada-v1' } }],
    ['at the new consent text', { acesso: true, sessao: { ...sessao, estado: 'interrogando', textoConsentimentoVersao: 'v1' } }],
  ] as const)('hides %s', (_quando, entrada) => {
    expect(mostraMenu(entrada)).toBe(false);
  });
});

describe('where the menu leads', () => {
  it('is Início, Conversa, Vagas and Currículo, in this order; the Conta is not in it (V2, V3)', () => {
    expect(ITENS_DO_MENU).toEqual(['inicio', 'conversa', 'vagas', 'curriculo']);
  });

  it.each(Object.entries(CAMINHO))('%s leads to a page that exists: %s', (_area, caminho) => {
    const [rota, ancora] = caminho.split('#');
    expect(existsSync(path.join(__dirname, '..', rota, 'page.tsx'))).toBe(true);
    // Into the home: to a part of it that is there.
    if (ancora) expect(readFileSync(path.join(__dirname, '_telas', 'casa.tsx'), 'utf8')).toContain(`id="${ancora}"`);
  });
});
