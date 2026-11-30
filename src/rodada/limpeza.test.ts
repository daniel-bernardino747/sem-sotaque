// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

/**
 * The cleanup sweeps the whole database, and the test one keeps rows of other
 * tests and runs: each test looks only at the accounts it made.
 */
import { randomUUID } from 'node:crypto';

import { eq } from 'drizzle-orm';
import { afterAll, beforeEach, describe, expect, inject, it, vi } from 'vitest';

import { cobrancaFalsa, type CobrancaFalsa } from '@/assinatura/falso';
import { entrar, gravarAssinatura, registrarConsentimento, sessaoDaConta } from '@/db';
import { db, fecharDb } from '@/db/client';
import * as t from '@/db/schema';

import { limparRodadas, type Mensagem } from './limpeza';

const semBanco = !inject('bancoDisponivel');
afterAll(fecharDb);

const DIA = 24 * 60 * 60 * 1000;
const ACEITE = new Date('2026-01-01T12:00:00Z');
/** `dias` days after the consent. */
const no = (dias: number) => new Date(ACEITE.getTime() + dias * DIA);

let cobranca: CobrancaFalsa;
let enviadas: Mensagem[];
let correioFora: boolean;
beforeEach(() => {
  cobranca = cobrancaFalsa();
  enviadas = [];
  correioFora = false;
  // A failure on one account is logged and the sweep goes on.
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

const limpar = (dias: number, simular = false) =>
  limparRodadas({
    agora: no(dias),
    simular,
    cobranca,
    enviar: async (m) => {
      if (correioFora) throw new Error('mail is down');
      enviadas.push(m);
    },
  });

/** An invented person who accepted `versao` on `ACEITE`. */
async function pessoa(versao = 'rodada-v1') {
  const email = `${randomUUID()}@exemplo.dev`;
  const r = await entrar({ provedor: 'github', idNoProvedor: randomUUID(), email, nome: 'Rodrigo' });
  if (r.tipo !== 'entrou') throw new Error(`expected to sign in, got ${r.tipo}`);
  const sessaoId = (await sessaoDaConta(r.conta.id))!.id;
  await registrarConsentimento(sessaoId, versao);
  await db().update(t.sessoes).set({ consentiuEm: ACEITE }).where(eq(t.sessoes.id, sessaoId));
  return { contaId: r.conta.id, sessaoId, email };
}

const avisosPara = (email: string) => enviadas.filter((m) => m.para === email);
const existe = async (contaId: string) => (await sessaoDaConta(contaId)) !== null;

async function assinou(contaId: string, status = 'active') {
  await gravarAssinatura(
    { id: `evt_${randomUUID()}`, tipo: 'customer.subscription.updated' },
    { id: `sub_${randomUUID()}`, cliente: `cus_${randomUUID()}`, status, inicio: no(10), fim: no(100), contaId },
  );
}

describe.skipIf(semBanco)('the warning', () => {
  it('goes out once, from day 83, with the first day the data can go', async () => {
    const p = await pessoa();

    await limpar(82);
    expect(avisosPara(p.email)).toHaveLength(0);

    await limpar(83);
    await limpar(84);
    const avisos = avisosPara(p.email);
    expect(avisos).toHaveLength(1);
    // 2026-01-01 + 90 days.
    expect(avisos[0].assunto).toBe('Seus dados da rodada grátis serão apagados em 1 de abril de 2026');
    expect(avisos[0].texto).toContain('/casa/exportar');
    // Nothing of the person but the address it goes to.
    expect(avisos[0].texto).not.toContain('Rodrigo');
  });

  it('that goes out late gives 7 days from then', async () => {
    const p = await pessoa();
    await limpar(100);
    // 2026-01-01 + 107 days.
    expect(avisosPara(p.email)[0].assunto).toContain('18 de abril de 2026');
  });

  it('is tried again when the sending fails', async () => {
    const p = await pessoa();
    correioFora = true;
    expect((await limpar(83)).falhas).toBeGreaterThan(0);

    correioFora = false;
    await limpar(84);
    expect(avisosPara(p.email)).toHaveLength(1);
  });

  it('is not for who accepted another consent or has ever subscribed', async () => {
    const completo = await pessoa('v4');
    const assinante = await pessoa();
    await assinou(assinante.contaId);
    const cancelou = await pessoa();
    await assinou(cancelou.contaId, 'canceled');

    await limpar(200);
    for (const p of [completo, assinante, cancelou]) expect(avisosPara(p.email)).toHaveLength(0);
  });
});

describe.skipIf(semBanco)('the erasing', () => {
  it('comes at day 90, after the warning, with the open Checkouts closed', async () => {
    const p = await pessoa();
    await limpar(83);

    await limpar(89);
    expect(await existe(p.contaId)).toBe(true);

    await limpar(90);
    expect(await existe(p.contaId)).toBe(false);
    expect(cobranca.fechados).toContain(p.contaId);
    const [conta] = await db().select().from(t.contas).where(eq(t.contas.id, p.contaId));
    expect(conta).toBeUndefined();
    const [sessao] = await db().select().from(t.sessoes).where(eq(t.sessoes.id, p.sessaoId));
    expect(sessao).toMatchObject({ rodadaAvisadaEm: null });
    const [evento] = await db().select().from(t.eventos).where(eq(t.eventos.sessaoId, p.sessaoId));
    expect(evento).toMatchObject({ tipo: 'apagou', dados: { motivo: 'limpeza' } });
  });

  it('comes the same for the round read in English, and never for another text in English', async () => {
    const rodada = await pessoa('rodada-v1-en');
    const completo = await pessoa('v4-en');
    await limpar(83);
    expect(avisosPara(rodada.email)).toHaveLength(1);
    expect(avisosPara(completo.email)).toHaveLength(0);

    await limpar(90);
    expect(await existe(rodada.contaId)).toBe(false);
    expect(await existe(completo.contaId)).toBe(true);
  });

  it('never comes in the run that warns, and waits 7 days from a late warning', async () => {
    const p = await pessoa();
    await limpar(100);
    await limpar(106);
    expect(await existe(p.contaId)).toBe(true);
    await limpar(107);
    expect(await existe(p.contaId)).toBe(false);
  });

  it('waits while no warning has gone out', async () => {
    const p = await pessoa();
    correioFora = true;
    await limpar(83);
    await limpar(200);
    expect(await existe(p.contaId)).toBe(true);
  });

  it('spares who subscribed after the warning, even if it ended', async () => {
    const ativa = await pessoa();
    const cancelou = await pessoa();
    await limpar(83);
    await assinou(ativa.contaId);
    await assinou(cancelou.contaId, 'canceled');

    await limpar(200);
    expect(await existe(ativa.contaId)).toBe(true);
    expect(await existe(cancelou.contaId)).toBe(true);
  });

  it('spares who subscribes while the Checkouts are being closed', async () => {
    const p = await pessoa();
    await limpar(83);
    const fechar = cobranca.fecharCheckouts;
    cobranca.fecharCheckouts = async (contaId) => {
      // The webhook lands between the list and the erasing.
      if (contaId === p.contaId) await assinou(contaId);
      return fechar(contaId);
    };

    await limpar(90);
    expect(await existe(p.contaId)).toBe(true);
  });

  it('spares who paid and whose webhook has not arrived, and who Stripe cannot answer for', async () => {
    const p = await pessoa();
    await limpar(83);

    cobranca.pagos.add(p.contaId);
    await limpar(90);
    expect(await existe(p.contaId)).toBe(true);

    cobranca.pagos.clear();
    cobranca.falhar = true;
    expect((await limpar(91)).falhas).toBeGreaterThan(0);
    expect(await existe(p.contaId)).toBe(true);

    cobranca.falhar = false;
    await limpar(92);
    expect(await existe(p.contaId)).toBe(false);
  });

  it('sends and erases nothing when only simulating', async () => {
    const avisar = await pessoa();
    expect((await limpar(90, true)).avisadas).toBeGreaterThan(0);
    expect(avisosPara(avisar.email)).toHaveLength(0);

    await limpar(90);
    const antes = cobranca.fechados.length;
    expect((await limpar(97, true)).apagadas).toBeGreaterThan(0);
    expect(cobranca.fechados).toHaveLength(antes);
    expect(await existe(avisar.contaId)).toBe(true);
  });
});

describe('MODO=local', () => {
  it('has no cleanup', async () => {
    vi.stubEnv('MODO', 'local');
    try {
      expect(await limpar(200)).toEqual({ avisadas: 0, apagadas: 0, falhas: 0 });
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
