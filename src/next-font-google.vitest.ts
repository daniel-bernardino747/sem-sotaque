// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

/**
 * `next/font/google` for vitest (vitest.config.ts): it is a compile-time
 * transform of Next, and outside the build there is no font to load. Each
 * font the app uses is a function that loads nothing. A font new to the app
 * goes here too.
 */
const fonte = () => ({ className: '', variable: '', style: { fontFamily: '' } });

export const Azeret_Mono = fonte;
export const Libre_Caslon_Display = fonte;
export const Instrument_Sans = fonte;
export const Schibsted_Grotesk = fonte;
export const JetBrains_Mono = fonte;
