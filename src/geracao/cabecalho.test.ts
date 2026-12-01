// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';

import { lerCabecalho } from './cabecalho';

const form = (campos: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries({ nome: 'Ana Inventada', email: 'ana@example.com', linkedin: 'linkedin.com/in/ana', github: '', local: 'Recife, Brazil', ...campos })) f.set(k, v);
  return f;
};

describe('lerCabecalho', () => {
  it('reads a complete header, GitHub optional, and turns a bare username into a link', () => {
    expect(lerCabecalho(form({}))).toEqual({
      ok: true,
      cabecalho: { nome: 'Ana Inventada', email: 'ana@example.com', linkedin: 'linkedin.com/in/ana', github: null, local: 'Recife, Brazil' },
    });
    expect(lerCabecalho(form({ github: '@ana-dev' }))).toMatchObject({ ok: true, cabecalho: { github: 'github.com/ana-dev' } });
  });

  it.each([
    [{ nome: 'A' }, 'nome'],
    [{ email: 'ana' }, 'email'],
    [{ linkedin: 'ana' }, 'linkedin'],
    [{ github: 'https://gitlab.com/x/y' }, 'github'],
    [{ local: 'Recife' }, 'local'],
    [{ local: 'Recife, Brazil (remoto)' }, 'disponibilidade'],
  ])('says what is wrong with %j by a code, which the screen says in its own language', (campos, erro) => {
    expect(lerCabecalho(form(campos))).toEqual({ ok: false, erro });
  });
});
