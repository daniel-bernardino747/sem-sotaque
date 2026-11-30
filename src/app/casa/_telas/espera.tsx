// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

import { faseDaEtapa, TEXTOS_DO_CURRICULO } from '../_textos/curriculo';

const INTERVALO_MS = 3000;

/** The old screen's words. */
const t = TEXTOS_DO_CURRICULO.pt.espera;

/**
 * A Vaga's waiting screen, in the old look until #30 (the new one is
 * `Escrevendo`): says what the background run is doing and reloads the page
 * until it is done.
 */
export function Espera({ etapa }: { etapa: string | null }) {
  const router = useRouter();
  useEffect(() => {
    const id = setInterval(() => router.refresh(), INTERVALO_MS);
    return () => clearInterval(id);
  }, [router]);

  return (
    <>
      <h1>{t.titulo}</h1>
      <p className="etapa" aria-live="polite">
        <span className="pontos" aria-hidden="true" />
        {faseDaEtapa(t, etapa)}
      </p>
      <p className="aviso">{t.aviso}</p>
    </>
  );
}
