// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Viewport } from 'next';
import type { ReactNode } from 'react';

import './painel.css';

export const metadata = { title: 'Painel · Clio', robots: { index: false, follow: false } };

/** Dark, unlike the app: the browser bar follows it. */
export const viewport: Viewport = { themeColor: '#1c3d8f', colorScheme: 'dark' };

/** Daniel's panel. The lock is in each page and action (`exigirAdmin`), not here. Always in Portuguese. */
export default function LayoutDoPainel({ children }: { children: ReactNode }) {
  return <div className="painel" lang="pt-BR">{children}</div>;
}
