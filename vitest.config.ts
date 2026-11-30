// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vitest/config';

import { TEST_DATABASE_URL } from './src/db/test-setup.ts';

export default defineConfig({
  resolve: {
    alias: {
      // The `@/*` path of tsconfig.json, which Next resolves on its own.
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      // A page that loads a font (the landing, step 29) can be rendered in a test.
      'next/font/google': fileURLToPath(new URL('./src/next-font-google.vitest.ts', import.meta.url)),
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    // Suites of several worktrees run together, on one disk and one Postgres: a
    // cold disk, or a `drop database` waiting for the server's checkpoint,
    // goes past vitest's 5 s (tests) and 10 s (hooks) with nothing stuck.
    testTimeout: 30_000,
    hookTimeout: 60_000,
    globalSetup: ['src/db/test-setup.ts'],
    // The database tests talk to their own database, never the dev one.
    env: { DATABASE_URL: TEST_DATABASE_URL },
  },
});
