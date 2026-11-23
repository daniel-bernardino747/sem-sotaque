// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';

/**
 * The unread count the inbox drives and two places show (the prototype's
 * `[data-unread]`): the "Entrada" folder and the inbox's own bar (the search
 * box in the top bar showed it too, before it became the line test). It starts
 * at the full inbox, as the page is served.
 */
const Contagem = createContext<{ n: number; mudar: (n: number) => void }>({ n: 0, mudar: () => {} });

export function ProvedorDaContagem({ inicial, children }: { inicial: number; children: ReactNode }) {
  const [n, mudar] = useState(inicial);
  return <Contagem.Provider value={{ n, mudar }}>{children}</Contagem.Provider>;
}

export function useContagem() {
  return useContext(Contagem);
}

/** The number, where the prototype has a bare `<span data-unread>`. */
export function NaoLidas({ className }: { className?: string }) {
  return (
    <span className={className} data-unread="">
      {useContagem().n}
    </span>
  );
}
