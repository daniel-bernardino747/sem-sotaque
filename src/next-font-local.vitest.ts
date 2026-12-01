// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

/**
 * `next/font/local` for vitest (vitest.config.ts): it is a compile-time
 * transform of Next, and outside the build there is no font to load. Any
 * call gives a font that loads nothing, so a new font needs nothing here.
 */
export default () => ({ className: '', variable: '', style: { fontFamily: '' } });
