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

import postgres from 'postgres';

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
  exigirTeste(url);
  return url;
}

/** Throws unless `url` is of a test database; returns its name. */
function exigirTeste(url: string): string {
  const nome = nomeEm(url);
  if (!/(^|[_-])test([_-]|$)/.test(nome) || nome.length > MAXIMO) {
    throw new Error(
      `TEST_DATABASE_URL: "${nome}" needs "test" as a word of its name (like "sem_sotaque_test") and at most ${MAXIMO} characters`,
    );
  }
  // The driver sends the query's parameters to Postgres, and this one wins over the path.
  if (new URL(url).searchParams.has('database')) {
    throw new Error('TEST_DATABASE_URL: the database goes in the path, not in a "database" parameter');
  }
  return nome;
}

/**
 * The URL of another database on the same server, for a test that needs one
 * to itself. It is always of one worktree, even when `TEST_DATABASE_URL` is
 * shared: `apagarBanco` would cut off another suite's test.
 */
export function urlDerivada(url: string, sufixo: string, raiz = RAIZ): string {
  const dono = resumo(`${nomeEm(url)} ${realpathSync.native(raiz)}`);
  return comNome(url, `sem_sotaque_test_${dono}_${sufixo}`);
}

const nomeEm = (url: string) => new URL(url).pathname.slice(1);

function comNome(url: string, nome: string): string {
  const u = new URL(url);
  u.pathname = `/${nome}`;
  return u.toString();
}

/** Runs `fazer` connected to the server of `url`, outside the test database. */
async function noServidor(url: string, fazer: (sql: postgres.Sql) => Promise<unknown>): Promise<void> {
  const sql = postgres(comNome(url, 'postgres'), { max: 1, onnotice: () => {}, connect_timeout: 3 });
  try {
    await fazer(sql);
  } finally {
    await sql.end();
  }
}

/**
 * Creates the test database of `url`, unless it exists. `pasta`, the worktree
 * it is of, stays as its comment: that is how the ones of removed worktrees
 * are found (CLAUDE.md). Null for a database that is of no single worktree.
 */
export async function criarBanco(url: string, pasta: string | null): Promise<void> {
  const nome = exigirTeste(url);
  await noServidor(url, async (sql) => {
    const existe = await sql`select 1 from pg_database where datname = ${nome}`;
    if (existe.length === 0) await sql.unsafe(`create database "${nome}"`);
    // Every time: a run stopped between the two would leave it without one. `comment on` takes no parameters.
    if (pasta) await sql.unsafe(`comment on database "${nome}" is '${pasta.replaceAll("'", "''")}'`);
  });
  await conferirBanco(url, nome);
}

/** Connects as the tests will, and throws if it is not to `nome`: nothing has been written yet. */
async function conferirBanco(url: string, nome: string): Promise<void> {
  const sql = postgres(url, { max: 1, onnotice: () => {}, connect_timeout: 3 });
  try {
    const [linha] = await sql`select current_database() as nome`;
    if (linha.nome !== nome) throw new Error(`the tests would use "${linha.nome}", not "${nome}"`);
  } finally {
    await sql.end();
  }
}

/** Erases the test database of `url`, even with a connection a broken run left open. */
export async function apagarBanco(url: string): Promise<void> {
  const nome = exigirTeste(url);
  await noServidor(url, (sql) => sql.unsafe(`drop database if exists "${nome}" with (force)`));
}
