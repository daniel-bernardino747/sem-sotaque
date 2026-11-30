// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { expect, it, vi } from 'vitest';

const atualizarGeracao = vi.hoisted(() => vi.fn(async (_id: string, _campos: { erro: string }) => {}));
vi.mock('@/db', () => ({
  atualizarGeracao,
  criarGeracao: vi.fn(),
  ultimaGeracao: async () => ({ id: 'g1', versao: 1, terminadaEm: null, erro: null }),
}));
vi.mock('@/erros', () => ({ registrarErro: vi.fn(async () => {}) }));
vi.mock('./pipeline', () => ({ gerarCurriculo: () => Promise.reject(new TypeError('a Padaria Fictícia')) }));

import { garantirGeracao } from './segundo-plano';

it('a failed generation keeps the kind of its error, not the message', async () => {
  await garantirGeracao('s1');
  await vi.waitFor(() => expect(atualizarGeracao).toHaveBeenCalled());
  expect(atualizarGeracao).toHaveBeenCalledWith('g1', { erro: 'TypeError', etapa: null });
});
