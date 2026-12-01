// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import localFont from 'next/font/local';

// The three faces of the landing and the app (V12). Only their wrappers carry
// these variables, which tokens.css reads; the panel has its own (layout.tsx).
//
// The files are in src/fontes. Each face takes two calls, one per subset,
// because `declarations` is of the whole call and each subset has its own
// `unicode-range`. Both files have the space and the "A": without the ranges,
// one word could mix the two. next/font reads this at build time, so every
// value is written out.
//
// The two calls are one family: next/font names it after the const of the
// latin call, and the latin-ext one declares that name. The latin call cannot
// declare another: in Turbopack, its variable would still have the const's
// name, and the text would be in the fallback font. Each const has a name no
// other face has, in layout.tsx too (src/fontes/fontes.test.ts).
//
// The latin-ext call comes first: both ranges have U+0304, U+0308 and U+0329,
// and the last face wins. Nothing uses its const. Turbopack, which makes our
// build, keeps its faces anyway; `next build --webpack` may drop them.
//
// The `fallback` of each is in src/fontes/reservas.css, which says why.
const instrumentSansExt = localFont({
  src: [
    { path: '../../fontes/instrument-sans/latin-ext.woff2', weight: '400', style: 'normal' },
    { path: '../../fontes/instrument-sans/latin-ext.woff2', weight: '500', style: 'normal' },
    { path: '../../fontes/instrument-sans/latin-ext.woff2', weight: '600', style: 'normal' },
    { path: '../../fontes/instrument-sans/latin-ext.woff2', weight: '700', style: 'normal' },
  ],
  display: 'swap',
  adjustFontFallback: false,
  declarations: [
    { prop: 'font-family', value: 'instrumentSans' },
    { prop: 'unicode-range', value: 'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF' },
  ],
});

const instrumentSans = localFont({
  src: [
    { path: '../../fontes/instrument-sans/latin.woff2', weight: '400', style: 'normal' },
    { path: '../../fontes/instrument-sans/latin.woff2', weight: '500', style: 'normal' },
    { path: '../../fontes/instrument-sans/latin.woff2', weight: '600', style: 'normal' },
    { path: '../../fontes/instrument-sans/latin.woff2', weight: '700', style: 'normal' },
  ],
  display: 'swap',
  variable: '--l-instrument',
  adjustFontFallback: false,
  fallback: ['instrumentSans Reserva'],
  declarations: [
    { prop: 'unicode-range', value: 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD' },
  ],
});

const schibstedGroteskExt = localFont({
  src: [
    { path: '../../fontes/schibsted-grotesk/latin-ext.woff2', weight: '600', style: 'normal' },
    { path: '../../fontes/schibsted-grotesk/latin-ext.woff2', weight: '700', style: 'normal' },
    { path: '../../fontes/schibsted-grotesk/latin-ext.woff2', weight: '800', style: 'normal' },
  ],
  display: 'swap',
  adjustFontFallback: false,
  declarations: [
    { prop: 'font-family', value: 'schibstedGrotesk' },
    { prop: 'unicode-range', value: 'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF' },
  ],
});

const schibstedGrotesk = localFont({
  src: [
    { path: '../../fontes/schibsted-grotesk/latin.woff2', weight: '600', style: 'normal' },
    { path: '../../fontes/schibsted-grotesk/latin.woff2', weight: '700', style: 'normal' },
    { path: '../../fontes/schibsted-grotesk/latin.woff2', weight: '800', style: 'normal' },
  ],
  display: 'swap',
  variable: '--l-schibsted',
  adjustFontFallback: false,
  fallback: ['schibstedGrotesk Reserva'],
  declarations: [
    { prop: 'unicode-range', value: 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD' },
  ],
});

const jetbrainsMonoExt = localFont({
  src: [
    { path: '../../fontes/jetbrains-mono/latin-ext.woff2', weight: '400', style: 'normal' },
    { path: '../../fontes/jetbrains-mono/latin-ext.woff2', weight: '500', style: 'normal' },
    { path: '../../fontes/jetbrains-mono/latin-ext.woff2', weight: '600', style: 'normal' },
    { path: '../../fontes/jetbrains-mono/latin-ext.woff2', weight: '800', style: 'normal' },
  ],
  display: 'swap',
  adjustFontFallback: false,
  declarations: [
    { prop: 'font-family', value: 'jetbrainsMono' },
    { prop: 'unicode-range', value: 'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF' },
  ],
});

const jetbrainsMono = localFont({
  src: [
    { path: '../../fontes/jetbrains-mono/latin.woff2', weight: '400', style: 'normal' },
    { path: '../../fontes/jetbrains-mono/latin.woff2', weight: '500', style: 'normal' },
    { path: '../../fontes/jetbrains-mono/latin.woff2', weight: '600', style: 'normal' },
    { path: '../../fontes/jetbrains-mono/latin.woff2', weight: '800', style: 'normal' },
  ],
  display: 'swap',
  variable: '--l-jetbrains',
  adjustFontFallback: false,
  fallback: ['jetbrainsMono Reserva'],
  declarations: [
    { prop: 'unicode-range', value: 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD' },
  ],
});

/** The classes that define --l-instrument, --l-schibsted and --l-jetbrains, for the wrapper that uses them. */
export const FONTES = `${instrumentSans.variable} ${schibstedGrotesk.variable} ${jetbrainsMono.variable}`;
