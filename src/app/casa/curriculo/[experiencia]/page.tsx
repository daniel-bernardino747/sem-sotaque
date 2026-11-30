// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { VIEWPORT_CLARO } from '@/app/_visual/viewport';

import { MolduraNova } from '../../_telas/moldura-nova';
import { MapaDaExperiencia } from '../../_telas/zoom';
import { experienciaDaRota } from '../_zoom';

export const metadata = { robots: { index: false, follow: false } };
export const viewport = VIEWPORT_CLARO;

/** The second level of the map: an experience and its stories. Only reads. */
export default async function PaginaDaExperiencia({ params }: { params: Promise<{ experiencia: string }> }) {
  const experiencia = await experienciaDaRota((await params).experiencia);

  return (
    <MolduraNova area="curriculo">
      <MapaDaExperiencia experiencia={experiencia} />
    </MolduraNova>
  );
}
