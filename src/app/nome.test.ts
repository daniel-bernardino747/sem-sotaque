// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { mostraAvisoDoNome } from './nome';

/**
 * Where the old name stays on purpose: what has to keep working (the Corpus
 * format, the address, the repository, the panel's cookie, the User-Agent,
 * the temporary folders) and what tells people about the new name. Any other
 * line that says it is a screen that was missed.
 */
const FICA = [
  /sem-sotaque\/corpus/,
  /semsotaque\.teamdbsolutions\.com/,
  /github\.com\/daniel-bernardino747\/sem-sotaque/,
  /sem-sotaque painel v1/,
  /'User-Agent': 'sem-sotaque'/,
  /'sem-sotaque-(import|assinatura|codex|render)-/,
  /novo nome do sem-sotaque|agora se chama Clio|antes chamada sem-sotaque/,
];
/** The old landing, no longer shown (step 29, "Achados"). */
const SEM_USO = ['capa.tsx'];

function arquivos(pasta: string): string[] {
  return readdirSync(pasta, { withFileTypes: true, recursive: true })
    .filter((f) => f.isFile() && /\.(tsx?|md)$/.test(f.name) && !/\.test\.tsx?$/.test(f.name) && !SEM_USO.includes(f.name))
    .map((f) => path.join(f.parentPath, f.name));
}

describe('the name Clio', () => {
  it('is the only one people read', () => {
    const sobras = arquivos(path.join(process.cwd(), 'src')).flatMap((arquivo) =>
      readFileSync(arquivo, 'utf8')
        .split('\n')
        .filter((linha) => /sem-sotaque/i.test(linha) && !FICA.some((f) => f.test(linha)))
        .map((linha) => `${path.relative(process.cwd(), arquivo)}: ${linha.trim().slice(0, 120)}`),
    );
    expect(sobras).toEqual([]);
    // Reads many files: with a cold disk or another suite running, more than vitest's 5 s.
  }, 60_000);

  it('is announced at the home until the end of 2026, only to who knew the old one', () => {
    const antiga = new Date('2026-11-01T12:00:00Z');
    expect(mostraAvisoDoNome(antiga, new Date('2026-12-15T12:00:00Z'))).toBe(true);
    // Midnight in Brasília.
    expect(mostraAvisoDoNome(antiga, new Date('2027-01-01T03:00:00Z'))).toBe(false);
    expect(mostraAvisoDoNome(new Date('2026-12-10T12:00:00Z'), new Date('2026-12-15T12:00:00Z'))).toBe(false);
  });
});
