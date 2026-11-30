// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { modo as modoDoAmbiente, type Modo } from '../modo';

import { formaDoErro } from './forma';

/**
 * What a log line or a saved row may say of an error. A message can quote the
 * résumé or the conversation, so hosted it is only the class and, when there
 * is one, the code (its own or its cause's): `ErroLlm (recusa)`. In
 * `MODO=local` it is the message: whoever runs it sees their own data.
 */
export function textoDoErro(erro: unknown, modo: Modo = modoDoAmbiente()): string {
  if (modo === 'local') return erro instanceof Error ? erro.message : String(erro);
  const forma = (e: unknown) => formaDoErro({ origem: 'servidor', onde: '', erro: e });
  const { classe, codigo } = forma(erro);
  const comCodigo = codigo ?? (erro instanceof Error && erro.cause ? forma(erro.cause).codigo : null);
  return comCodigo ? `${classe} (${comCodigo})` : classe;
}
