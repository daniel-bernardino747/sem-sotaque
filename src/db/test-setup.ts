// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

/**
 * Vitest global setup for the database tests: makes sure the test database
 * exists and is migrated, and tells the tests whether Postgres is there at all.
 * Without it (no `docker compose up db`) the integration tests skip, like the
 * render tests do without Tectonic.
 */
import type { TestProject } from 'vitest/node';

import { criarBanco, RAIZ, urlDeTeste } from './banco-de-teste.ts';
import { migrar } from './migrate.ts';

export const TEST_DATABASE_URL = urlDeTeste(process.env.TEST_DATABASE_URL, RAIZ);

declare module 'vitest' {
  export interface ProvidedContext {
    bancoDisponivel: boolean;
  }
}

export default async function setup(project: TestProject) {
  try {
    // A database chosen by hand may be of more than one worktree.
    await criarBanco(TEST_DATABASE_URL, process.env.TEST_DATABASE_URL ? null : RAIZ);
  } catch (erro) {
    // Only "nobody is listening" means no database. A wrong password or a
    // missing role is a broken setup and must fail, not skip the suite.
    if ((erro as { code?: string }).code !== 'ECONNREFUSED') throw erro;
    console.warn(`database tests skipped: nothing listening at ${new URL(TEST_DATABASE_URL).host}`);
    project.provide('bancoDisponivel', false);
    return;
  }

  await migrar(TEST_DATABASE_URL);
  project.provide('bancoDisponivel', true);
}
