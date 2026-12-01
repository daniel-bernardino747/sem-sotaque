// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

'use client';

import { useRouter } from 'next/navigation';
import { startTransition } from 'react';

/**
 * "Abrir de novo" on an error screen. Next 16.1's `reset()` only draws again
 * what the server already sent, so after a server error it shows the same
 * failure. The page is asked for again in the same transition.
 */
export function useAbrirDeNovo(reset: () => void): () => void {
  const rota = useRouter();
  return () =>
    startTransition(() => {
      rota.refresh();
      reset();
    });
}
