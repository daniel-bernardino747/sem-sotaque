// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { VIEWPORT_CLARO } from '@/app/_visual/viewport';

import { MolduraNova } from '../../../_telas/moldura-nova';
import { TelaDaHistoria } from '../../../_telas/zoom';
import { historiaDaRota } from '../../_zoom';

export const metadata = { robots: { index: false, follow: false } };
export const viewport = VIEWPORT_CLARO;

/** The third level of the map: a story. Only reads. */
export default async function PaginaDaHistoria({ params }: { params: Promise<{ experiencia: string; historia: string }> }) {
  const ids = await params;
  const { experiencia, historia } = await historiaDaRota(ids.experiencia, ids.historia);

  return (
    <MolduraNova area="curriculo">
      <TelaDaHistoria experiencia={experiencia} historia={historia} />
    </MolduraNova>
  );
}
