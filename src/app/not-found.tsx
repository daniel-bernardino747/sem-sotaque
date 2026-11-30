// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { linguaAtual } from '@/lingua/servidor';

import { TEXTOS_PUBLICOS } from './_publica/_textos/publica';
import { MolduraPublica } from './_publica/moldura';
import { VIEWPORT_CLARO } from './_visual/viewport';

export const viewport = VIEWPORT_CLARO;

/** The same page for every link that leads nowhere, so none says whether it ever existed. */
export default async function NaoEncontrada() {
  const lingua = await linguaAtual();
  const t = TEXTOS_PUBLICOS[lingua].naoEncontrada;
  return (
    <MolduraPublica lingua={lingua}>
      <h1>{t.titulo}</h1>
      <p>{t.texto}</p>
    </MolduraPublica>
  );
}
