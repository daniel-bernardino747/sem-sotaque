// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import postgres from 'postgres';
import { afterAll, describe, expect, inject, it } from 'vitest';

import { apagarBanco, criarBanco, nomeDoBanco, urlDerivada, urlDeTeste } from './banco-de-teste';
import { TEST_DATABASE_URL } from './test-setup';

const base = mkdtempSync(path.join(tmpdir(), 'bancos-'));
afterAll(() => rmSync(base, { recursive: true, force: true }));

/** An invented worktree: a folder at `partes`, under a temporary one. */
function worktree(...partes: string[]): string {
  const pasta = path.join(base, ...partes);
  mkdirSync(pasta, { recursive: true });
  return pasta;
}

const banco = (url: string) => new URL(url).pathname.slice(1);
const em = (nome: string) => `postgres://u:s@localhost:5432/${nome}`;

describe('the test database of a worktree', () => {
  it('has a name Postgres takes whole, whatever the path', () => {
    const pastas = [
      worktree('a'.repeat(60)),
      worktree("Código do João's (cópia) ; drop 100%"),
      worktree('日本語'),
      worktree('---'),
    ];
    for (const pasta of pastas) {
      const nome = nomeDoBanco(pasta);
      expect(nome).toMatch(/^sem_sotaque_test_[a-z0-9_]+$/);
      expect(nome.length).toBeLessThanOrEqual(63);
    }
  });

  it('is the same in every run, and never that of another worktree', () => {
    const pastas = [
      worktree('um', 'sem-sotaque'),
      worktree('outro', 'sem-sotaque'),
      worktree('um', 'sem_sotaque'),
      worktree(`${'a'.repeat(50)}1`),
      worktree(`${'a'.repeat(50)}2`),
    ];
    const nomes = pastas.map(nomeDoBanco);
    expect(new Set(nomes).size).toBe(pastas.length);
    expect(pastas.map(nomeDoBanco)).toEqual(nomes);
    expect(nomeDoBanco(`${pastas[0]}${path.sep}`)).toBe(nomes[0]);
  });

  it('is the default, and TEST_DATABASE_URL wins over it', () => {
    const pasta = worktree('padrao');
    expect(banco(urlDeTeste(undefined, pasta))).toBe(nomeDoBanco(pasta));
    expect(urlDeTeste(em('outro_test'), pasta)).toBe(em('outro_test'));
  });

  it('is never the dev or the production one', () => {
    const pasta = worktree('guarda');
    for (const nome of ['sem_sotaque', 'postgres', 'producao', 'contest', '']) {
      expect(() => urlDeTeste(em(nome), pasta), nome).toThrow('TEST_DATABASE_URL');
    }
    // The driver's `database` parameter wins over the path; empty, it becomes the user's name.
    for (const desvio of ['?database=sem_sotaque', '?database=', '?ssl=false&database=sem_sotaque']) {
      expect(() => urlDeTeste(em(`x_test${desvio}`), pasta), desvio).toThrow('database');
    }
    // Postgres would cut it, and the database created would be another.
    expect(() => urlDeTeste(em(`test_${'a'.repeat(60)}`), pasta)).toThrow('TEST_DATABASE_URL');
  });

  it('has others derived from it, each of one worktree even when TEST_DATABASE_URL is shared', () => {
    const [um, outro] = [worktree('deriva', 'um'), worktree('deriva', 'outro')];
    for (const url of [em('x_test'), em(`test_${'a'.repeat(58)}`), em(nomeDoBanco(um))]) {
      const derivadas = [
        urlDerivada(url, 'migracao', um),
        urlDerivada(url, 'migracao', outro),
        urlDerivada(url, 'painel', um),
      ];
      expect(new Set([url, ...derivadas].map(banco)).size).toBe(4);
      for (const d of derivadas) {
        expect(banco(d).length).toBeLessThanOrEqual(63);
        expect(() => urlDeTeste(d, um)).not.toThrow();
      }
      expect(urlDerivada(url, 'migracao', um)).toBe(derivadas[0]);
    }
  });
});

describe.skipIf(!inject('bancoDisponivel'))('a database the tests create', () => {
  it('says which folder it is of, so the ones of removed worktrees can be found', async () => {
    const url = urlDerivada(TEST_DATABASE_URL, 'pasta');
    const pasta = String.raw`C:\código\a cópia do João's`;
    await apagarBanco(url);
    await criarBanco(url, null);
    const sql = postgres(url, { max: 1 });
    try {
      // A run that stopped right after creating it left it without the folder.
      await criarBanco(url, pasta);
      const [linha] = await sql`
        select shobj_description(oid, 'pg_database') as pasta from pg_database where datname = current_database()`;
      expect(linha.pasta).toBe(pasta);
    } finally {
      await sql.end();
      await apagarBanco(url);
    }
  });

  it('refuses to create or erase one that is not a test database', async () => {
    const dev = em('sem_sotaque');
    await expect(criarBanco(dev, base)).rejects.toThrow('needs "test"');
    await expect(apagarBanco(dev)).rejects.toThrow('needs "test"');
  });
});
