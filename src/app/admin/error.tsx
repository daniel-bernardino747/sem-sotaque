// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

'use client';

import { useEffect } from 'react';

import { useAbrirDeNovo } from '@/erros/abrir-de-novo';
import { enviarRelato, relatoDoNavegador } from '@/erros/relato';

/**
 * A screen of the panel that broke. Inside the panel's layout, so it keeps the
 * panel's look and Portuguese: the app's `error.tsx` has the app's look and the
 * language chosen (V16). It shows nothing of the error.
 */
export default function DeuErradoNoPainel({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const abrirDeNovo = useAbrirDeNovo(reset);
  useEffect(() => {
    enviarRelato(relatoDoNavegador('limite', error, window.location.pathname));
  }, [error]);
  return (
    <main>
      <h1>Algo deu errado nesta tela</h1>
      <p>Tente abrir de novo; se continuar, volte daqui a pouco.</p>
      <p>
        <button type="button" onClick={abrirDeNovo}>
          Abrir de novo
        </button>
      </p>
    </main>
  );
}
