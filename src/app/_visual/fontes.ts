// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import localFont from 'next/font/local';

// The three faces of the landing and the app (V12). Only their wrappers carry
// these variables, which tokens.css reads; the panel has its own (layout.tsx).
//
// The files are in src/fontes. Each face takes two calls, one per subset,
// because `declarations` is of the whole call and each subset has its own
// `unicode-range`. The same `font-family` in both makes them one family, as
// they come from Google. Both files have the space and the "A": without the
// ranges, one word could mix the two. next/font reads this at build time, so
// every value is written out.
const uiExt = localFont({
  src: [
    { path: '../../fontes/instrument-sans/latin-ext.woff2', weight: '400', style: 'normal' },
    { path: '../../fontes/instrument-sans/latin-ext.woff2', weight: '500', style: 'normal' },
    { path: '../../fontes/instrument-sans/latin-ext.woff2', weight: '600', style: 'normal' },
    { path: '../../fontes/instrument-sans/latin-ext.woff2', weight: '700', style: 'normal' },
  ],
  display: 'swap',
  adjustFontFallback: false,
  declarations: [
    { prop: 'font-family', value: 'Instrument Sans' },
    { prop: 'unicode-range', value: 'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF' },
  ],
});

const ui = localFont({
  src: [
    { path: '../../fontes/instrument-sans/latin.woff2', weight: '400', style: 'normal' },
    { path: '../../fontes/instrument-sans/latin.woff2', weight: '500', style: 'normal' },
    { path: '../../fontes/instrument-sans/latin.woff2', weight: '600', style: 'normal' },
    { path: '../../fontes/instrument-sans/latin.woff2', weight: '700', style: 'normal' },
  ],
  display: 'swap',
  variable: '--l-instrument',
  declarations: [
    { prop: 'font-family', value: 'Instrument Sans' },
    { prop: 'unicode-range', value: 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD' },
  ],
});

const tituloExt = localFont({
  src: [
    { path: '../../fontes/schibsted-grotesk/latin-ext.woff2', weight: '600', style: 'normal' },
    { path: '../../fontes/schibsted-grotesk/latin-ext.woff2', weight: '700', style: 'normal' },
    { path: '../../fontes/schibsted-grotesk/latin-ext.woff2', weight: '800', style: 'normal' },
  ],
  display: 'swap',
  adjustFontFallback: false,
  declarations: [
    { prop: 'font-family', value: 'Schibsted Grotesk' },
    { prop: 'unicode-range', value: 'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF' },
  ],
});

const titulo = localFont({
  src: [
    { path: '../../fontes/schibsted-grotesk/latin.woff2', weight: '600', style: 'normal' },
    { path: '../../fontes/schibsted-grotesk/latin.woff2', weight: '700', style: 'normal' },
    { path: '../../fontes/schibsted-grotesk/latin.woff2', weight: '800', style: 'normal' },
  ],
  display: 'swap',
  variable: '--l-schibsted',
  declarations: [
    { prop: 'font-family', value: 'Schibsted Grotesk' },
    { prop: 'unicode-range', value: 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD' },
  ],
});

const monoExt = localFont({
  src: [
    { path: '../../fontes/jetbrains-mono/latin-ext.woff2', weight: '400', style: 'normal' },
    { path: '../../fontes/jetbrains-mono/latin-ext.woff2', weight: '500', style: 'normal' },
    { path: '../../fontes/jetbrains-mono/latin-ext.woff2', weight: '600', style: 'normal' },
    { path: '../../fontes/jetbrains-mono/latin-ext.woff2', weight: '800', style: 'normal' },
  ],
  display: 'swap',
  adjustFontFallback: false,
  declarations: [
    { prop: 'font-family', value: 'JetBrains Mono' },
    { prop: 'unicode-range', value: 'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF' },
  ],
});

const mono = localFont({
  src: [
    { path: '../../fontes/jetbrains-mono/latin.woff2', weight: '400', style: 'normal' },
    { path: '../../fontes/jetbrains-mono/latin.woff2', weight: '500', style: 'normal' },
    { path: '../../fontes/jetbrains-mono/latin.woff2', weight: '600', style: 'normal' },
    { path: '../../fontes/jetbrains-mono/latin.woff2', weight: '800', style: 'normal' },
  ],
  display: 'swap',
  variable: '--l-jetbrains',
  declarations: [
    { prop: 'font-family', value: 'JetBrains Mono' },
    { prop: 'unicode-range', value: 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD' },
  ],
});

/** The classes that define --l-instrument, --l-schibsted and --l-jetbrains, for the wrapper that uses them. */
export const FONTES = `${ui.variable} ${titulo.variable} ${mono.variable}`;
