// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { VIEWPORT_CLARO } from '@/app/_visual/viewport';

import { sessaoDaRota } from '../_sessao';
import { MolduraNova } from '../_telas/moldura-nova';
import { Vagas } from '../_telas/vagas';

export const metadata = { robots: { index: false, follow: false } };
export const viewport = VIEWPORT_CLARO;

/** Vagas (`/casa/vagas`): open before the gate too, to say what is missing (V4). */
export default async function PaginaDasVagas() {
  const sessao = await sessaoDaRota();

  return (
    <MolduraNova area="vagas">
      <Vagas sessao={sessao} />
    </MolduraNova>
  );
}
