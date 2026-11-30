// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { redirect } from 'next/navigation';

import { VIEWPORT_CLARO } from '@/app/_visual/viewport';
import { entradaAtual } from '@/conta/servidor';

import { Conta } from '../_telas/conta';
import { MolduraNova } from '../_telas/moldura-nova';

export const metadata = { robots: { index: false, follow: false } };
export const viewport = VIEWPORT_CLARO;

/**
 * The Conta (`/casa/conta`, V3). Open to any signed-in account, before the
 * consent and without a subscription too: taking the Corpus, signing out and
 * erasing need neither, so it never goes through `sessaoDaRota`.
 */
export default async function PaginaDaConta() {
  const entrada = await entradaAtual();
  if (!entrada?.sessao) redirect('/entrar');

  return (
    <MolduraNova area="conta">
      <Conta conta={entrada.conta} sessao={entrada.sessao} />
    </MolduraNova>
  );
}
