// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { lerCorpoDaPagina } from '@/conta/pagina';
import { sessaoComAcesso } from '@/conta/servidor';
import { encerrarSessao } from '@/db';
import { antesDaCasa } from '@/sessao/tela';

/**
 * The person left the end section without sending anything: the page sends a
 * beacon (`navigator.sendBeacon`) and the session moves `pronto` → `encerrado`.
 * Nothing else changes: the PDF and "apagar meus dados" stay where they were.
 */
export async function POST(request: Request) {
  const sessao = await sessaoComAcesso();
  if (sessao === 'sem_conta') return new Response(null, { status: 401 });
  // Without a subscription (step 21): the home shows the paywall.
  if (sessao === 'sem_acesso') return new Response(null, { status: 402 });
  // The end is for the session its page was made for, which the beacon says in its body.
  if (!(await lerCorpoDaPagina(request, sessao)).daPagina) return new Response(null, { status: 403 });
  // With a consent to answer, the home asks for it first.
  if (antesDaCasa(sessao)) return new Response(null, { status: 409 });
  await encerrarSessao(sessao.id);
  return new Response(null, { status: 204 });
}
