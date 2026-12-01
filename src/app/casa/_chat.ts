// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { z } from 'zod';

import type { OpcaoOferta } from '@/avaliador';
import { sessaoPorId } from '@/db';
import { anotarAtrito, registrarErro } from '@/erros';
import type { Progresso } from '@/interrogatorio/estado';
import { conversaTerminou } from '@/interrogatorio/fim';
import { emSerie, ocupada } from '@/interrogatorio/trava';
import { ErroTurno, turno, type Entrada } from '@/interrogatorio/turno';

/** The interrogation's events, one JSON object per line. */
export type EventoChat =
  | { t: 'texto'; d: string }
  /** Drop what streamed: the question is being rewritten. */
  | { t: 'reiniciar' }
  | { t: 'fim'; progresso: Progresso; encerrado: boolean; opcoes: OpcaoOferta[] }
  | { t: 'erro'; mensagem: string };

const corpo = z.discriminatedUnion('tipo', [
  z.object({ tipo: z.literal('resposta'), texto: z.string().trim().min(1).max(4000) }),
  z.object({ tipo: z.literal('pular') }),
  /** `deNovo`: the "Tentar de novo" after a failed turn, counted as a friction (step 26). */
  z.object({ tipo: z.literal('continuar'), deNovo: z.literal(true).optional() }),
  z.object({ tipo: z.literal('escolher'), id: z.string().uuid() }),
]);

/**
 * A turn of a conversation, streamed: the person's answer (or "pular esta", a
 * pick under the offer to stop, or nothing to get the next question) in, the
 * question out as it is written. The general conversation and each Vaga's
 * (step 16) have their own messages and share one lock.
 * The caller has checked that the session may talk, and that `pedido`, the body
 * it read, is from a page of that session (`lerCorpoDaPagina`). Whether the
 * conversation ended is checked again inside the lock.
 */
export async function turnoEmFluxo(pedido: unknown, sessaoId: string, vagaId: string | null = null): Promise<Response> {
  const lido = corpo.safeParse(pedido);
  if (!lido.success) return new Response(null, { status: 400 });
  const { deNovo, ...entrada }: Entrada & { deNovo?: true } = lido.data;
  if (deNovo) await anotarAtrito(sessaoId, 'tentou_de_novo', { onde: 'chat' });

  // One turn per session at a time: a double tap or a second tab gets a 409
  // rather than two answers interleaved. A Vaga's conversation shares the lock,
  // since it writes the same Corpus as the general one.
  if (ocupada(sessaoId)) {
    // The screen reloads on a 409 and asks again: the loop of step 09's findings.
    await anotarAtrito(sessaoId, 'turno_ocupado');
    return new Response(null, { status: 409 });
  }

  const codificar = new TextEncoder();
  // The person can leave mid-turn (closed tab, phone locked). The turn goes on
  // without them, so the question is saved and waiting when they come back:
  // a write to a stream nobody reads must not throw into the model call.
  let saiu = false;
  // The status waits for the check inside the lock: the conversation may have
  // ended after the route's own check, and a turn now would open it again (V6).
  let responderSeTerminou!: (terminou: boolean) => void;
  const terminou = new Promise<boolean>((resolve) => (responderSeTerminou = resolve));
  const fluxo = new ReadableStream<Uint8Array>({
    async start(controller) {
      const enviar = (evento: EventoChat) => {
        if (saiu) return;
        try {
          controller.enqueue(codificar.encode(`${JSON.stringify(evento)}\n`));
        } catch {
          saiu = true;
        }
      };
      try {
        const r = await emSerie(sessaoId, async () => {
          const sessao = await sessaoPorId(sessaoId);
          const acabou = sessao !== null && (await conversaTerminou(sessao, vagaId));
          responderSeTerminou(acabou);
          if (acabou) return null;
          return turno(sessaoId, entrada, {
            vagaId,
            aoTexto: (d) => enviar({ t: 'texto', d }),
            aoReiniciar: () => enviar({ t: 'reiniciar' }),
          });
        });
        if (r) enviar({ t: 'fim', progresso: r.progresso, encerrado: r.encerrado, opcoes: r.opcoes });
      } catch (erro) {
        // If the check itself failed, the stream says so, without waiting for the record.
        responderSeTerminou(false);
        if (!(erro instanceof ErroTurno)) {
          // The session id, never the token: the token is the person's credential.
          await registrarErro({ origem: 'servidor', onde: 'turno', erro, sessaoId, log: `interrogation turn failed for session ${sessaoId}:` });
        }
        enviar({ t: 'erro', mensagem: 'Não consegui continuar agora. Tente de novo em instantes.' });
      } finally {
        if (!saiu) controller.close();
      }
    },
    cancel() {
      saiu = true;
    },
  });

  if (await terminou) return new Response(null, { status: 409 });
  return new Response(fluxo, {
    headers: {
      'Content-Type': 'application/x-ndjson; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Accel-Buffering': 'no',
    },
  });
}
