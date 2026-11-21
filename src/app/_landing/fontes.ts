// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { Instrument_Sans, JetBrains_Mono, Schibsted_Grotesk } from 'next/font/google';

// The landing's three faces, the ones the prototype loads from Google Fonts and
// uses (its Archivo and Geist are loaded there but no rule reaches them). Only
// the landing carries these variables; the rest of the app keeps its banknote
// faces (layout.tsx).
const ui = Instrument_Sans({
  weight: ['400', '500', '600', '700'],
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
  variable: '--l-instrument',
});

const titulo = Schibsted_Grotesk({
  weight: ['600', '700', '800'],
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
  variable: '--l-schibsted',
});

const mono = JetBrains_Mono({
  weight: ['400', '500', '600', '800'],
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
  variable: '--l-jetbrains',
});

/** The classes that define --l-instrument, --l-schibsted and --l-jetbrains, for the `.landing` wrapper. */
export const FONTES = `${ui.variable} ${titulo.variable} ${mono.variable}`;
