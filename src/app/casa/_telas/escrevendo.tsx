// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { linguaAtual } from '@/lingua/servidor';

import { faseDaEtapa, TEXTOS_DO_CURRICULO } from '../_textos/curriculo';
import { Recarregar } from './recarregar';

/**
 * While a Version is written in the background: the stage it is in. It reads
 * the page again until it is done, so each new stage is also said to a screen
 * reader. `titulo` says which résumé it is, when it is not the general one.
 */
export async function Escrevendo({ etapa, titulo }: { etapa: string | null; titulo?: string }) {
  const t = TEXTOS_DO_CURRICULO[await linguaAtual()].espera;
  return (
    <section className="c-cartao c-centro">
      <img className="c-rosto c-grande" src="/clio/clio-rosto.webp" alt="" width={88} height={88} />
      <h2>{titulo ?? t.titulo}</h2>
      <p role="status">{faseDaEtapa(t, etapa)}</p>
      <p className="c-suave c-pequeno">{t.aviso}</p>
      <Recarregar />
    </section>
  );
}
