// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

/**
 * httpOnly; `secure` in production; `lax` so the redirect back from GitHub or
 * Google (a top-level GET from their site) still carries it.
 */
export const opcoesDoCookie = (maxAge: number) =>
  ({
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge,
  }) as const;
