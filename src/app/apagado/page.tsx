// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { connection } from 'next/server';

import { DadosApagados } from '@/app/_publica/apagado';
import { VIEWPORT_CLARO } from '@/app/_visual/viewport';
import { linguaAtual } from '@/lingua/servidor';
import { modo } from '@/modo';

export const metadata = { robots: { index: false, follow: false } };
export const viewport = VIEWPORT_CLARO;

/** Where "Apagar meus dados" lands: the account is gone with the data, so there is nobody to show it to but this page. */
export default async function PaginaDoApagado() {
  // Per request: the same image runs both modes.
  await connection();
  return <DadosApagados lingua={await linguaAtual()} deConta local={modo() === 'local'} />;
}
