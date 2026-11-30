// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { inspect } from 'node:util';

import { sql } from 'drizzle-orm';
import { afterAll, describe, expect, inject, it } from 'vitest';

import { db, fecharDb } from './client';
import * as t from './schema';

afterAll(fecharDb);

const falha = (consulta: PromiseLike<unknown>) =>
  Promise.resolve(consulta).then(
    () => expect.unreachable(),
    (erro: unknown) => erro as Error & { cause: { code: string } },
  );

/** All a log could print of an error: the message, the stack and every field, hidden ones and the cause's too. */
const tudo = (erro: Error) => `${erro.message}\n${erro.stack}\n${inspect(erro, { depth: 10, showHidden: true })}`;

describe.skipIf(!inject('bancoDisponivel'))('an error from the database', () => {
  it('holds no value of the query, only the reason it failed', async () => {
    const erro = await falha(
      db().insert(t.erros).values({ sessaoId: 'Padaria Fictícia', origem: 'servidor', onde: 'x', classe: 'Error' }),
    );
    expect(erro.message).toContain('Failed query');
    expect(erro.cause.code).toBe('22P02');
    expect(tudo(erro)).not.toContain('Padaria');
  });

  it('holds nothing of the row that Postgres describes', async () => {
    const erro = await falha(db().execute(sql`insert into erros (onde) values (${'Padaria Fictícia'})`));
    expect(erro.cause.code).toBe('23502');
    expect(tudo(erro)).not.toContain('Padaria');
  });

  it('holds none of them inside a transaction either', async () => {
    const erro = await falha(
      db().transaction((tx) => tx.execute(sql`insert into erros (onde) values (${'Padaria Fictícia'})`)),
    );
    expect(erro.cause.code).toBe('23502');
    expect(tudo(erro)).not.toContain('Padaria');
  });
});
