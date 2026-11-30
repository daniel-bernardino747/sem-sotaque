// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Viewport } from 'next';
import { Azeret_Mono } from 'next/font/google';
import type { ReactNode } from 'react';

import { HTML_LANG } from '@/lingua';
import { ProvedorDaLingua } from '@/lingua/cliente';
import { linguaAtual } from '@/lingua/servidor';

import './globals.css';

// The panel's labels and numbers (globals.css). On the <html>, where `:root` reads it. The app's faces are in _visual/fontes.ts.
const mono = Azeret_Mono({
  weight: ['400', '600'],
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
  variable: '--mono-carregada',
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
    <html lang={HTML_LANG[lingua]} className={mono.variable}>
      <body>
        <ProvedorDaLingua lingua={lingua}>{children}</ProvedorDaLingua>
      </body>
    </html>
  );
}
