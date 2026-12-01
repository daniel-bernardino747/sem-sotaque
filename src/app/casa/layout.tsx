// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { ReactNode } from 'react';

import { MemoriaDosGuardados } from './_telas/memoria-dos-guardados';

/**
 * Around every screen of `/casa`, and it draws nothing: it stays while the
 * server changes the screen inside, and goes away outside `/casa`. Each
 * screen still checks who is signed in.
 */
export default function LayoutDaCasa({ children }: { children: ReactNode }) {
  return <MemoriaDosGuardados>{children}</MemoriaDosGuardados>;
}
