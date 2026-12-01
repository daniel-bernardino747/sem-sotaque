// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { lerCorpoDaPagina } from '@/conta/pagina';
import { sessaoComAcesso } from '@/conta/servidor';
import { vagaDaSessao } from '@/db';
import { conversaTerminou } from '@/interrogatorio/fim';
import { antesDaCasa } from '@/sessao/tela';

import { turnoEmFluxo } from '../../../_chat';

/**
 * A turn of a Vaga's conversation (step 16), streamed (`../../../_chat.ts`).
 * Signed out is a 401. Another account's Vaga, an emptied one or an unknown id is a 404; a Vaga
 * not yet confirmed (its checklist is what the conversation asks) is a 409. A
 * page of another session is a 403, whatever the Vaga.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const sessao = await sessaoComAcesso();
  if (sessao === 'sem_conta') return new Response(null, { status: 401 });
  // Without a subscription (step 21): the home shows the paywall.
  if (sessao === 'sem_acesso') return new Response(null, { status: 402 });
  // A turn is for the session its page was made for. A 403, since on a 409 the
  // screen reads the page again. Not JSON is a 400, after the checks below.
  const { corpo, daPagina } = await lerCorpoDaPagina(request, sessao);
  if (corpo !== null && !daPagina) return new Response(null, { status: 403 });
  const vaga = await vagaDaSessao(sessao.id, id);
  if (!vaga) return new Response(null, { status: 404 });
  if (vaga.estagio !== 'confirmada' || antesDaCasa(sessao)) return new Response(null, { status: 409 });
  // Only the Vaga's button opens it (V6): not a chat left open in another tab.
  if (await conversaTerminou(sessao, vaga.id)) return new Response(null, { status: 409 });
  return turnoEmFluxo(corpo, sessao.id, vaga.id);
}
