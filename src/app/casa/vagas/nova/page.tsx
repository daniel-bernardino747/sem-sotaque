// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { redirect } from 'next/navigation';

import { VIEWPORT_CLARO } from '@/app/_visual/viewport';
import { vagasLiberadas } from '@/db';

import { CAMINHO } from '../../_menu';
import { sessaoDaRota } from '../../_sessao';
import { MolduraNova } from '../../_telas/moldura-nova';
import { VagaNova } from '../../_telas/vaga-nova';

export const metadata = { robots: { index: false, follow: false } };
export const viewport = VIEWPORT_CLARO;

/** "Achei uma vaga" (`/casa/vagas/nova`). Closed until the gate opens (P5); the list says why. */
export default async function PaginaDaVagaNova() {
  const sessao = await sessaoDaRota();
  if (!(await vagasLiberadas(sessao.id))) redirect(CAMINHO.vagas);

  return (
    <MolduraNova area="vagas">
      <VagaNova sessao={sessao} />
    </MolduraNova>
  );
}
