// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

/**
 * The right to the free round (step 30, docs/decisoes.md R2): one per account
 * and one per e-mail, only for who is starting. The cleanup (R11) erases the
 * whole account, so who already uses the app (another consent accepted) or has
 * ever subscribed has none: they would lose the career they told. An account
 * without an e-mail has none either, because the warning before the cleanup
 * has nowhere to go; that leaves out the account of `MODO=local` too (R13).
 */
import { and, eq, isNotNull, isNull, like, lte, or } from 'drizzle-orm';

import { PREFIXO_DA_RODADA, textoDaRodada } from '../conteudo/consentimento';

import { assinaturaDaConta } from './assinaturas';
import { db } from './client';
import { sessaoDaConta } from './contas';
import { assinaturas, contas, eventos, rodadas, sessoes, testers } from './schema';

/** `textoDaRodada`, for a query. */
const comTextoDaRodada = like(sessoes.textoConsentimentoVersao, `${PREFIXO_DA_RODADA}%`);

/** The e-mail to keep with the account's round, as `rodadas` keeps it, or null when the account has no right to one. */
async function emailParaRodada(contaId: string): Promise<string | null> {
  const [[conta], sessao, assinatura] = await Promise.all([
    db().select({ email: contas.email }).from(contas).where(eq(contas.id, contaId)),
    sessaoDaConta(contaId),
    assinaturaDaConta(contaId),
  ]);
  // Any subscription row, even one that ended: the account is out of the cleanup too.
  if (!sessao || assinatura) return null;
  if (sessao.estado !== 'novo' && !textoDaRodada(sessao.textoConsentimentoVersao)) return null;
  return conta?.email?.trim().toLowerCase() || null;
}

/**
 * Whether the account can start its free round, for a screen to show. Only
 * `usarRodada` decides: two requests at once can both read true here.
 */
export async function podeFazerRodada(contaId: string): Promise<boolean> {
  const email = await emailParaRodada(contaId);
  if (!email) return false;
  const [usada] = await db()
    .select({ contaId: rodadas.contaId })
    .from(rodadas)
    .where(or(eq(rodadas.contaId, contaId), eq(rodadas.email, email)));
  return !usada;
}

/**
 * Marks the account's free round as used, as it starts. False when there was
 * none to use: the table's two keys let only one request through.
 */
export async function usarRodada(contaId: string): Promise<boolean> {
  const email = await emailParaRodada(contaId);
  if (!email) return false;
  const usadas = await db().insert(rodadas).values({ contaId, email }).onConflictDoNothing().returning();
  return usadas.length === 1;
}

/**
 * Who subscribed after the free round accepted the whole consent, `versao`:
 * it replaces the round's text. Where the person was and the reading opt-in
 * stay. Anyone on another text, or none, is left alone.
 */
export async function aceitarConsentimentoCompleto(sessaoId: string, versao: string): Promise<void> {
  await db().transaction(async (tx) => {
    const [aceitou] = await tx
      .update(sessoes)
      .set({ textoConsentimentoVersao: versao, consentiuEm: new Date() })
      .where(and(eq(sessoes.id, sessaoId), comTextoDaRodada, isNull(sessoes.apagadaEm)))
      .returning({ id: sessoes.id });
    if (aceitou) await tx.insert(eventos).values({ sessaoId, tipo: 'consentiu', dados: { versao, reaceite: true } });
  });
}

// ---- the cleanup (R11) ------------------------------------------------------

type Tx = Parameters<Parameters<ReturnType<typeof db>['transaction']>[0]>[0];

const DIA_MS = 24 * 60 * 60 * 1000;
/** Days from the consent to the warning, and to the erasing. */
const AVISO_DIAS = 83;
const PRAZO_DIAS = 90;
/** Days a warned person has, however late the warning went out. */
const DEPOIS_DO_AVISO_DIAS = 7;

const somar = (data: Date, dias: number) => new Date(data.getTime() + dias * DIA_MS);

/** The first moment a person warned at `avisadaEm` can be erased. */
export function primeiraDataDaLimpeza(consentiuEm: Date, avisadaEm: Date): Date {
  return new Date(Math.max(somar(consentiuEm, PRAZO_DIAS).getTime(), somar(avisadaEm, DEPOIS_DO_AVISO_DIAS).getTime()));
}

/** Who the cleanup is for: the round's consent was the last accepted, and no subscription, not even one that ended. */
const naLimpeza = and(comTextoDaRodada, isNull(sessoes.apagadaEm), isNull(assinaturas.contaId));

/** Who is to be warned now: the e-mail is the account's, or the one the round began with if the provider hides it now. */
export async function rodadasParaAvisar(agora: Date): Promise<{ sessaoId: string; email: string | null; consentiuEm: Date }[]> {
  const linhas = await db()
    .select({ sessaoId: sessoes.id, email: contas.email, emailDaRodada: rodadas.email, consentiuEm: sessoes.consentiuEm })
    .from(sessoes)
    .innerJoin(testers, eq(testers.id, sessoes.testerId))
    .innerJoin(contas, eq(contas.id, testers.contaId))
    .leftJoin(assinaturas, eq(assinaturas.contaId, contas.id))
    .leftJoin(rodadas, eq(rodadas.contaId, contas.id))
    .where(and(naLimpeza, isNull(sessoes.rodadaAvisadaEm), lte(sessoes.consentiuEm, somar(agora, -AVISO_DIAS))));
  return linhas.map((l) => ({
    sessaoId: l.sessaoId,
    email: l.email?.trim() || l.emailDaRodada,
    // The `lte` above leaves out the null ones.
    consentiuEm: l.consentiuEm!,
  }));
}

/** The e-mail service took the warning. */
export async function marcarAvisoDaRodada(sessaoId: string, agora: Date): Promise<void> {
  await db().update(sessoes).set({ rodadaAvisadaEm: agora }).where(and(eq(sessoes.id, sessaoId), isNull(sessoes.apagadaEm)));
}

/** Who may be erased now. A list to go through: `venceuARodada` decides, inside the erasing. */
export async function rodadasParaApagar(agora: Date): Promise<{ sessaoId: string; contaId: string }[]> {
  return db()
    .select({ sessaoId: sessoes.id, contaId: contas.id })
    .from(sessoes)
    .innerJoin(testers, eq(testers.id, sessoes.testerId))
    .innerJoin(contas, eq(contas.id, testers.contaId))
    .leftJoin(assinaturas, eq(assinaturas.contaId, contas.id))
    .where(
      and(
        naLimpeza,
        isNotNull(sessoes.rodadaAvisadaEm),
        lte(sessoes.consentiuEm, somar(agora, -PRAZO_DIAS)),
        lte(sessoes.rodadaAvisadaEm, somar(agora, -DEPOIS_DO_AVISO_DIAS)),
      ),
    );
}

/**
 * Whether `sessao`, already locked by `apagarSessao`, is still to be erased.
 * Locks the account too: a webhook writing its subscription either came first,
 * and is seen here, or waits and finds no account.
 */
export async function venceuARodada(tx: Tx, sessao: typeof sessoes.$inferSelect, agora: Date): Promise<boolean> {
  if (!textoDaRodada(sessao.textoConsentimentoVersao) || !sessao.consentiuEm || !sessao.rodadaAvisadaEm || !sessao.testerId) return false;
  if (agora < primeiraDataDaLimpeza(sessao.consentiuEm, sessao.rodadaAvisadaEm)) return false;
  const [conta] = await tx
    .select({ id: contas.id })
    .from(contas)
    .innerJoin(testers, eq(testers.contaId, contas.id))
    .where(eq(testers.id, sessao.testerId))
    .for('update', { of: contas });
  if (!conta) return false;
  const [assinatura] = await tx.select({ contaId: assinaturas.contaId }).from(assinaturas).where(eq(assinaturas.contaId, conta.id));
  return !assinatura;
}
