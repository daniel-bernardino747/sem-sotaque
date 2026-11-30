// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { redirect } from 'next/navigation';
import { expect, it } from 'vitest';

import { tentar } from './envio';

const SEM_RESPOSTA = { erro: 'sem_resposta' };
const form = new FormData();

it('gives what the server answered', async () => {
  const enviar = async (anterior: { erro: string }, f: FormData) => ({ erro: `${anterior.erro}, ${f === form}` });
  expect(await tentar(enviar, { erro: 'antes' }, form, SEM_RESPOSTA)).toEqual({ erro: 'antes, true' });
});

it('a send that failed is an error of the form, so the page and what was typed stay', async () => {
  const semRede = async () => {
    throw new TypeError('Failed to fetch');
  };
  expect(await tentar(semRede, { erro: 'antes' }, form, SEM_RESPOSTA)).toEqual(SEM_RESPOSTA);
});

it('a redirect still leads where it goes', async () => {
  const leva = async () => redirect('/casa/conversa');
  await expect(tentar(leva, { erro: 'antes' }, form, SEM_RESPOSTA)).rejects.toMatchObject({
    digest: expect.stringContaining('/casa/conversa'),
  });
});
