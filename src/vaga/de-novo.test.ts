// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { eq } from 'drizzle-orm';
import { afterAll, describe, expect, inject, it, vi } from 'vitest';

import { entrar, sessaoDaConta } from '@/db';
import { db, fecharDb } from '@/db/client';
import * as t from '@/db/schema';

// Nothing is read here: only whether a reading would start, and for whom.
const lerVaga = vi.hoisted(() => vi.fn(async () => Promise.reject(new Error('invented failure'))));
vi.mock('./leitura', () => ({ lerVaga }));

const { garantirLeitura } = await import('./index');

const semBanco = !inject('bancoDisponivel');
afterAll(fecharDb);

/** The session of a new, invented account. */
async function sessao(): Promise<string> {
  const r = await entrar({ provedor: 'github', idNoProvedor: `de-novo-${crypto.randomUUID()}`, email: null, nome: null });
  if (r.tipo !== 'entrou') throw new Error(r.tipo);
  return (await sessaoDaConta(r.conta.id))!.id;
}

async function vagaQueFalhou(sessaoId: string): Promise<string> {
  const [v] = await db()
    .insert(t.vagas)
    .values({ sessaoId, texto: 'Acme is hiring.', estagio: 'leitura_falhou' } as typeof t.vagas.$inferInsert)
    .returning({ id: t.vagas.id });
  return v.id;
}

const estagio = async (id: string) => (await db().select().from(t.vagas).where(eq(t.vagas.id, id)))[0].estagio;

describe.skipIf(semBanco)('reading a Vaga again', () => {
  it('is only for a Vaga of the session', async () => {
    const [dona, outra] = [await sessao(), await sessao()];
    const vagaId = await vagaQueFalhou(dona);
    await garantirLeitura(outra, vagaId, { deNovo: true });
    expect(await estagio(vagaId)).toBe('leitura_falhou');
    expect(lerVaga).not.toHaveBeenCalled();
  });

  it('starts for its own session', async () => {
    const dona = await sessao();
    const vagaId = await vagaQueFalhou(dona);
    await garantirLeitura(dona, vagaId, { deNovo: true });
    await vi.waitFor(() => expect(lerVaga).toHaveBeenCalledTimes(1));
    await vi.waitFor(async () => expect(await estagio(vagaId)).toBe('leitura_falhou'));
  });
});
