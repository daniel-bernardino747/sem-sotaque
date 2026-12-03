// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { Moldura } from '../../_telas/moldura';
import { varianteDe } from '../../_telas/prototipo-linha';
import { MapaDaExperiencia } from '../../_telas/zoom';
import { experienciaDaRota } from '../_zoom';

export const metadata = { robots: { index: false, follow: false } };

/** The second level of the map: an experience and its stories. Only reads. */
export default async function PaginaDaExperiencia({
  params,
  searchParams,
}: {
  params: Promise<{ experiencia: string }>;
  searchParams?: Promise<{ variante?: string }>;
}) {
  const experiencia = await experienciaDaRota((await params).experiencia);

  return (
    <Moldura area="curriculo">
      <MapaDaExperiencia experiencia={experiencia} variante={varianteDe((await searchParams)?.variante)} />
    </Moldura>
  );
}
