// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { lerCorpoDaPagina } from '@/conta/pagina';
import { sessaoComAcesso } from '@/conta/servidor';
import { conversaTerminou } from '@/interrogatorio/fim';
import { antesDaCasa } from '@/sessao/tela';

import { turnoEmFluxo } from '../_chat';

/** A turn of the general conversation, streamed (`../_chat.ts`). */
export async function POST(request: Request) {
  const sessao = await sessaoComAcesso();
  if (sessao === 'sem_conta') return new Response(null, { status: 401 });
  // Without a subscription (step 21): the home shows the paywall.
  if (sessao === 'sem_acesso') return new Response(null, { status: 402 });
  // A turn is for the session its page was made for. A 403, since on a 409 the
  // screen reads the page again. Not JSON is a 400, after the checks below.
  const { corpo, daPagina } = await lerCorpoDaPagina(request, sessao);
  if (corpo !== null && !daPagina) return new Response(null, { status: 403 });
  // Not talking (before the interrogation, or with the résumé owed), or with a
  // consent to answer: the page shows what to do. After the
  // résumé, the conversation goes on as a retomada (step 14).
  if (!['interrogando', 'pronto', 'encerrado'].includes(sessao.estado) || antesDaCasa(sessao)) {
    return new Response(null, { status: 409 });
  }
  // Once it ended, only its buttons open it again (V6): not a chat left open in another tab.
  if (await conversaTerminou(sessao)) return new Response(null, { status: 409 });
  return turnoEmFluxo(corpo, sessao.id);
}
