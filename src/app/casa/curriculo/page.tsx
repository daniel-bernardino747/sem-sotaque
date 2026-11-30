// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { VIEWPORT_CLARO } from '@/app/_visual/viewport';

import { MolduraNova } from '../_telas/moldura-nova';
import { Curriculo } from '../_telas/resultado';
import { MapaDaCarreira } from '../_telas/zoom';
import { sessaoDoCurriculo, zoomDaSessao } from './_zoom';

export const metadata = { robots: { index: false, follow: false } };
export const viewport = VIEWPORT_CLARO;

/**
 * The Currículo area (`/casa/curriculo`): the career, the first level of the
 * map, with the general résumé around it (the header, the waiting screen, the
 * newest Version and its history, "gerar de novo" and the end of the v0).
 */
export default async function PaginaDoCurriculo() {
  const sessao = await sessaoDoCurriculo();
  const zoom = await zoomDaSessao(sessao.id);

  return (
    <MolduraNova area="curriculo">
      <Curriculo sessao={sessao} mapa={<MapaDaCarreira zoom={zoom} />} />
    </MolduraNova>
  );
}
