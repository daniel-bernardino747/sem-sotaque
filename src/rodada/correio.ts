// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

/**
 * The app's e-mail (step 30, docs/decisoes.md R11), through Resend: only the
 * warning before the free round's cleanup. Plain text, so nothing tracks it.
 */
import type { Mensagem } from './limpeza';

const DE = 'sem-sotaque <avisos@semsotaque.teamdbsolutions.com>';
const RESPONDER_PARA = 'hello@teamdbsolutions.com';

/** A refusal, as its HTTP status: Resend's message can carry the person's address. */
class ErroDoCorreio extends Error {
  override name = 'ErroDoCorreio';
  constructor(readonly status: number) {
    super(`Resend refused the e-mail: ${status}`);
  }
}

/** Throws at once without `RESEND_API_KEY`; the function it returns throws unless Resend took the e-mail. */
export function correioDaResend(): (mensagem: Mensagem) => Promise<void> {
  const chave = process.env.RESEND_API_KEY?.trim();
  if (!chave) throw new Error('RESEND_API_KEY is not set');
  return async ({ para, assunto, texto }) => {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${chave}`, 'Content-Type': 'application/json', 'User-Agent': 'sem-sotaque' },
      body: JSON.stringify({ from: DE, to: [para], reply_to: RESPONDER_PARA, subject: assunto, text: texto }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!r.ok) throw new ErroDoCorreio(r.status);
  };
}
