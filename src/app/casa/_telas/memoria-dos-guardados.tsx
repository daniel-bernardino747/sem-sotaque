// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

'use client';

import { createContext, useEffect, useReducer, type Dispatch, type ReactNode } from 'react';
import { flushSync } from 'react-dom';

import { mudarGuardados, type Guardados, type MudancaDosGuardados } from './nao-enviados';

export const ContextoDosGuardados = createContext<{ guardados: Guardados; mudar: Dispatch<MudancaDosGuardados> }>({
  guardados: {},
  mudar: () => {},
});

/**
 * Keeps the texts not saved while the server changes the screen, only in
 * React's memory. It is in the layout of `/casa` (casa/layout.tsx): going
 * from there to `/entrar` ("Sair") or `/apagado` drops it, as a reload does.
 */
export function MemoriaDosGuardados({ children }: { children: ReactNode }) {
  const [guardados, mudar] = useReducer(mudarGuardados, {});
  useEffect(() => {
    // The browser may keep the whole page for its "Back", even after signing
    // out: the texts go before it is frozen.
    const saiu = () => flushSync(() => mudar({ t: 'saiu' }));
    window.addEventListener('pagehide', saiu);
    return () => window.removeEventListener('pagehide', saiu);
  }, []);
  return <ContextoDosGuardados value={{ guardados, mudar }}>{children}</ContextoDosGuardados>;
}
