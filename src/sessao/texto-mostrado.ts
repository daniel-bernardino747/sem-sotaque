// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

/**
 * Which consent text the server showed, carried by the form (V24). The answer
 * records that version, not one chosen again: by then, another tab may have
 * changed the language. The browser cannot make the seal, nor use one of
 * another session. Next's `bind` would not do: it sends the value in the open,
 * and nothing checks it on the way back.
 */
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

import { separarLingua, versaoNaLingua, type LinguaDoTexto } from '@/conteudo/consentimento';
import { inglesDisponivel, linguaAtual } from '@/lingua/servidor';

/**
 * Random, and only in this process: enough for the single app instance (as in
 * `interrogatorio/trava.ts`). After a restart, a screen already open shows the
 * text again. On `globalThis` because the page and the action may each load
 * this file.
 */
const CHAVE = Symbol.for('sem-sotaque.chave-do-texto-mostrado');
const processo = globalThis as { [CHAVE]?: Buffer };

function selar(sessaoId: string, versao: string): string {
  const chave = (processo[CHAVE] ??= randomBytes(32));
  return `${versao}.${createHmac('sha256', chave).update(JSON.stringify([sessaoId, versao])).digest('base64url')}`;
}

function iguais(a: string, b: string): boolean {
  const [x, y] = [Buffer.from(a), Buffer.from(b)];
  return x.length === y.length && timingSafeEqual(x, y);
}

export interface TextoMostrado {
  versao: string;
  /** What the text is in, and so all the screen around it. */
  lingua: LinguaDoTexto;
  /** Goes in the form as `selo`. */
  selo: string;
}

/** The version of `texto` to show this session, in the language of the app if it is offered in it. */
export async function textoParaMostrar(sessaoId: string, texto: string): Promise<TextoMostrado> {
  const versao = versaoNaLingua(texto, await linguaAtual());
  return { versao, lingua: separarLingua(versao).lingua, selo: selar(sessaoId, versao) };
}

/**
 * The version of `texto` this session was shown, from the form's `selo`; null
 * if it is missing or not valid, or if the version is no longer offered. Then
 * nothing is recorded, and the text shows again.
 */
export function versaoMostrada(sessaoId: string, texto: string, selo: unknown): string | null {
  if (typeof selo !== 'string') return null;
  const linguas: LinguaDoTexto[] = inglesDisponivel() ? ['pt', 'en'] : ['pt'];
  const oferecidas = linguas.map((lingua) => versaoNaLingua(texto, lingua));
  return oferecidas.find((versao) => iguais(selo, selar(sessaoId, versao))) ?? null;
}
