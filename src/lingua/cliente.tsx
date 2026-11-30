// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

'use client';

import { createContext, useContext, type ReactNode } from 'react';

import type { Lingua } from '.';

/** Portuguese until someone says otherwise. */
const ContextoDaLingua = createContext<Lingua>('pt');

/** Hands the server's language to the client components inside. */
export function ProvedorDaLingua({ lingua, children }: { lingua: Lingua; children: ReactNode }) {
  return <ContextoDaLingua value={lingua}>{children}</ContextoDaLingua>;
}

/**
 * The language, in a client component. It is the server's, in the first HTML
 * already: nothing reads the cookie in the browser, so the wrong one never
 * flashes. Under the old frame, it is always Portuguese.
 */
export function useLingua(): Lingua {
  return useContext(ContextoDaLingua);
}
