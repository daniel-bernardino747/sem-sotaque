// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

/**
 * Which database the tests use. Each worktree has its own, so suites running
 * at the same time never see each other's rows or migrations.
 */
import { createHash } from 'node:crypto';
import { realpathSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** Postgres cuts a longer name without failing, and two could become one. */
const MAXIMO = 63;

/** The worktree this file is in, whatever folder the tests run from. */
export const RAIZ = fileURLToPath(new URL('../..', import.meta.url));

const resumo = (texto: string) => createHash('sha256').update(texto).digest('hex').slice(0, 16);

/**
 * The test database of the worktree at `raiz`. The hash of its real path is
 * what makes it unique; the folder's name only helps people recognize it.
 */
export function nomeDoBanco(raiz: string): string {
  const real = realpathSync.native(raiz);
  const pasta = path
    .basename(real)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .slice(0, 16)
    .replace(/^_+|_+$/g, '');
  return ['sem_sotaque_test', pasta, resumo(real)].filter(Boolean).join('_');
}

/**
 * The tests' URL: `TEST_DATABASE_URL` (`definida`), else the worktree's own.
 * The tests write, erase and sweep, so a name without the word "test" is
 * refused: it could be the dev or the production database.
 */
export function urlDeTeste(definida: string | undefined, raiz: string): string {
  const url = definida || `postgres://sem_sotaque:sem_sotaque@localhost:5432/${nomeDoBanco(raiz)}`;
  const nome = nomeEm(url);
  if (!/(^|[_-])test([_-]|$)/.test(nome) || nome.length > MAXIMO) {
    throw new Error(
      `TEST_DATABASE_URL: "${nome}" needs "test" as a word of its name (like "sem_sotaque_test") and at most ${MAXIMO} characters`,
    );
  }
  return url;
}

/** The URL of another database on the same server, for a test that needs one to itself. */
export function urlDerivada(url: string, sufixo: string): string {
  const nome = nomeEm(url);
  const inteiro = `${nome}_${sufixo}`;
  return comNome(url, inteiro.length <= MAXIMO ? inteiro : `sem_sotaque_test_${resumo(nome)}_${sufixo}`);
}

export const nomeEm = (url: string) => new URL(url).pathname.slice(1);

export function comNome(url: string, nome: string): string {
  const u = new URL(url);
  u.pathname = `/${nome}`;
  return u.toString();
}
