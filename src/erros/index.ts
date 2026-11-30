// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

/**
 * The one place an error is recorded (step 26). The `console.error` stays for
 * the container log, with the kind of the error, never its message
 * (`./texto`); the database gets only the shape (`./forma`). In `MODO=local`
 * nothing is written, and the terminal gets the message. Recording never
 * throws into the caller.
 */
import { gravarErro, limparErrosVencidos, registrarAtrito, type Atrito } from '../db/erros';
import { modo as modoDoAmbiente, type Modo } from '../modo';

import { formaDoErro, type FormaDoErro, type OrigemErro } from './forma';
import { textoDoErro } from './texto';

export { formaDoErro, soPermitidos, type FormaDoErro, type OrigemErro } from './forma';

export interface ErroARegistrar {
  origem: OrigemErro;
  /** The stage (`import`, `turno`, `geracao`…) or the screen. */
  onde: string;
  /** Raw, as caught: only its shape is kept. */
  erro: unknown;
  sessaoId?: string | null;
  digest?: string | null;
  /** What the container log says before the error's kind; defaults to `onde`. Nothing the person wrote. */
  log?: string;
}

/** The cleanup of the 90 days runs at most this often per process: no cron. */
const LIMPEZA_A_CADA_MS = 60 * 60 * 1000;
let ultimaLimpeza = 0;

export async function registrarErro(
  entrada: ErroARegistrar,
  opcoes: { agora?: Date; modo?: Modo } = {},
): Promise<void> {
  const { erro } = entrada;
  console.error(entrada.log ?? `${entrada.onde} failed:`, textoDoErro(erro, opcoes.modo));
  await registrarForma(formaDoErro(entrada), entrada.sessaoId ?? null, opcoes);
}

/**
 * Writes a shape already reduced (`registrarErro`, or the browser's post),
 * unless in `MODO=local`, and runs the 90-day cleanup now and then. A failure
 * is logged, never thrown.
 */
export async function registrarForma(
  forma: FormaDoErro,
  sessaoId: string | null,
  opcoes: { agora?: Date; modo?: Modo } = {},
): Promise<void> {
  try {
    if ((opcoes.modo ?? modoDoAmbiente()) === 'local') return;
    const agora = opcoes.agora ?? new Date();
    await gravarErro(forma, sessaoId, agora);
    if (Date.now() - ultimaLimpeza >= LIMPEZA_A_CADA_MS) {
      ultimaLimpeza = Date.now();
      await limparErrosVencidos(agora);
    }
  } catch (falha) {
    console.error('recording the error failed:', textoDoErro(falha, opcoes.modo));
  }
}

/**
 * A friction (step 26): "Tentar de novo" with where it was tapped, or the busy
 * turn's 409. Like an error: nothing in `MODO=local`, never thrown.
 */
export async function anotarAtrito(sessaoId: string, tipo: Atrito, dados: Record<string, unknown> = {}): Promise<void> {
  try {
    if (modoDoAmbiente() === 'local') return;
    await registrarAtrito(sessaoId, tipo, dados);
  } catch (falha) {
    console.error(`recording ${tipo} failed:`, textoDoErro(falha));
  }
}
