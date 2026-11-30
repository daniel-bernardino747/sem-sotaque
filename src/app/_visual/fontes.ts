// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { Instrument_Sans, JetBrains_Mono, Schibsted_Grotesk } from 'next/font/google';

// The three faces of the redesign, for the landing and the new frame (V12).
// Only their wrappers carry these variables, which tokens.css reads; the old
// screens keep their banknote faces (layout.tsx) until #36.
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

/** The classes that define --l-instrument, --l-schibsted and --l-jetbrains, for the wrapper that uses them. */
export const FONTES = `${ui.variable} ${titulo.variable} ${mono.variable}`;
