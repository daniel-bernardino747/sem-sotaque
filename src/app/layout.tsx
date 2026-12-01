// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Viewport } from 'next';
import localFont from 'next/font/local';
import type { ReactNode } from 'react';

import { HTML_LANG } from '@/lingua';
import { ProvedorDaLingua } from '@/lingua/cliente';
import { linguaAtual } from '@/lingua/servidor';

import '@/fontes/reservas.css';
import './globals.css';

// The panel's labels and numbers (globals.css). On the <html>, where `:root` reads it.
// The app's faces are in _visual/fontes.ts, which says why there are two calls and where the names come from.
const azeretMonoExt = localFont({
  src: [
    { path: '../fontes/azeret-mono/latin-ext.woff2', weight: '400', style: 'normal' },
    { path: '../fontes/azeret-mono/latin-ext.woff2', weight: '600', style: 'normal' },
  ],
  display: 'swap',
  adjustFontFallback: false,
  declarations: [
    { prop: 'font-family', value: 'azeretMono' },
    { prop: 'unicode-range', value: 'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF' },
  ],
});

const azeretMono = localFont({
  src: [
    { path: '../fontes/azeret-mono/latin.woff2', weight: '400', style: 'normal' },
    { path: '../fontes/azeret-mono/latin.woff2', weight: '600', style: 'normal' },
  ],
  display: 'swap',
  variable: '--mono-carregada',
  adjustFontFallback: false,
  fallback: ['azeretMono Reserva'],
  declarations: [
    { prop: 'unicode-range', value: 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD' },
  ],
});

export const metadata = {
  title: 'Clio',
};

/** Of every page. The panel (admin/layout.tsx) and the 404 (not-found.tsx) set their own colours. */
export const viewport: Viewport = {
  themeColor: '#ffffff',
  colorScheme: 'light',
  // Android shrinks the layout when the keyboard opens, so the chat's composer stays above it.
  interactiveWidget: 'resizes-content',
};

/**
 * The page's `lang` follows the language (V22). What is inside says its own:
 * the frames and the landing in their wrappers, and the legal texts and the
 * panel, in Portuguese.
 */
export default async function RootLayout({ children }: { children: ReactNode }) {
  const lingua = await linguaAtual();
  return (
    <html lang={HTML_LANG[lingua]} className={azeretMono.variable}>
      <body>
        <ProvedorDaLingua lingua={lingua}>{children}</ProvedorDaLingua>
      </body>
    </html>
  );
}
