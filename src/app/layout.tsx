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

export const viewport: Viewport = {
  // The banknote is cobalt in both themes, so the browser bar is too.
  themeColor: '#1c3d8f',
  colorScheme: 'dark',
  // Android shrinks the layout when the keyboard opens, so the chat's composer stays above it.
  interactiveWidget: 'resizes-content',
};

/**
 * The page's `lang` follows the language (V22). The body says Portuguese
 * again, so the old screens are marked as they should. The rest says its own:
 * a screen in the two languages in its wrapper, as the new frames and the
 * landing do, and the legal texts and the panel, in Portuguese.
 */
export default async function RootLayout({ children }: { children: ReactNode }) {
  const lingua = await linguaAtual();
  return (
    <html lang={HTML_LANG[lingua]} className={mono.variable}>
      <body lang="pt-BR">
        <ProvedorDaLingua lingua={lingua}>{children}</ProvedorDaLingua>
      </body>
    </html>
  );
}
