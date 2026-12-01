// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { UnrecognizedActionError } from 'next/dist/client/components/unrecognized-action-error';
import { redirect } from 'next/navigation';
import { expect, it } from 'vitest';

import { tentar, type FalhaDoEnvio } from './envio';

interface Estado {
  erro: FalhaDoEnvio | 'do_servidor' | null;
  texto: string;
}
const ANTES: Estado = { erro: null, texto: 'o que já estava' };
const form = new FormData();

it('gives what the server answered', async () => {
  const enviar = async (_anterior: Estado, f: FormData): Promise<Estado> => ({ erro: 'do_servidor', texto: String(f === form) });
  expect(await tentar(enviar, ANTES, form)).toEqual({ erro: 'do_servidor', texto: 'true' });
});

it.each([
  ['did not reach the server', new TypeError('Failed to fetch'), 'sem_resposta'],
  ['is from before a deploy, which no retry fixes', new UnrecognizedActionError('no such action'), 'pagina_antiga'],
])('a send that %s is an error of the form, so the page and what was typed stay', async (_quando, falha, erro) => {
  const enviar = async (): Promise<Estado> => {
    throw falha;
  };
  expect(await tentar(enviar, ANTES, form)).toEqual({ ...ANTES, erro });
});

it('a redirect still leads where it goes', async () => {
  const enviar = async (): Promise<Estado> => redirect('/casa/conversa');
  await expect(tentar(enviar, ANTES, form)).rejects.toMatchObject({ digest: expect.stringContaining('/casa/conversa') });
});
