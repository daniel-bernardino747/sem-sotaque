// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { VIEWPORT_CLARO } from '@/app/_visual/viewport';

import { sessaoDaRota } from '../_sessao';
import { Moldura } from '../_telas/moldura';
import { Curriculo } from '../_telas/resultado';
import { MapaDaCarreira } from '../_telas/zoom';
import { zoomDaSessao } from './_zoom';

export const metadata = { robots: { index: false, follow: false } };
export const viewport = VIEWPORT_CLARO;

/**
 * The Currículo area (`/casa/curriculo`): the career, the first level of the
 * map, with the general résumé around it. It opens before there is a résumé
 * too, to say what is missing (V6).
 */
export default async function PaginaDoCurriculo() {
  const sessao = await sessaoDaRota();
  const zoom = await zoomDaSessao(sessao.id);

  return (
    <Moldura area="curriculo">
      <Curriculo sessao={sessao} mapa={<MapaDaCarreira zoom={zoom} />} />
    </Moldura>
  );
}
