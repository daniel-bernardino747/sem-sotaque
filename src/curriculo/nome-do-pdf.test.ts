// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';

import { nomeDoPdf } from './nome-do-pdf';

describe('the PDF file name (step 42)', () => {
  it('names a Vaga’s résumé <empresa>--<pessoa>-<cargo>, in kebab case without accents or seniority', () => {
    expect(nomeDoPdf({ nome: 'Fulana de Tal Araújo', versao: 2, vaga: { empresa: 'Padaria São João Ltda.', cargo: 'Desenvolvedora Back-end Sênior' } })).toBe(
      'padaria-sao-joao-ltda--fulana-de-tal-araujo-desenvolvedora-back-end.pdf',
    );
    expect(nomeDoPdf({ nome: 'Ada Fixture', versao: 1, vaga: { empresa: 'Acme', cargo: 'Senior Frontend Engineer' } })).toBe(
      'acme--ada-fixture-frontend-engineer.pdf',
    );
  });

  it('names the general résumé <pessoa>-resume', () => {
    expect(nomeDoPdf({ nome: 'Ada Fixture', versao: 3 })).toBe('ada-fixture-resume.pdf');
  });

  it('falls back to the old name when a part is missing', () => {
    expect(nomeDoPdf({ nome: '', versao: 3 })).toBe('resume-v3.pdf');
    expect(nomeDoPdf({ nome: 'Ada Fixture', versao: 2, vaga: { empresa: null, cargo: 'Backend Engineer' } })).toBe('resume-vaga-v2.pdf');
    expect(nomeDoPdf({ nome: 'Ada Fixture', versao: 2, vaga: { empresa: 'Acme', cargo: '  ' } })).toBe('resume-vaga-v2.pdf');
    expect(nomeDoPdf({ nome: '???', versao: 1, vaga: { empresa: 'Acme', cargo: 'Backend Engineer' } })).toBe('resume-vaga-v1.pdf');
  });
});
