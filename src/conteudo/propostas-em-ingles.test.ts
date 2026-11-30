// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

/**
 * The English legal texts are only a proposal (V24), in
 * `docs/propostas/textos-legais-en/`. What a test can hold of a translation:
 * the same blocks in the same order, with the same numbers, names and
 * contacts. Whether it says the same thing is for a person to review.
 */
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import type { Trecho } from './consentimento';
import { blocos, type Bloco } from './documento';

const RAIZ = resolve(__dirname, '..', '..');
const PROPOSTAS = join(RAIZ, 'docs', 'propostas', 'textos-legais-en');

const emPortugues = (nome: string) => readFileSync(join(RAIZ, 'src', 'conteudo', nome), 'utf8');
const emIngles = (nome: string) => readFileSync(join(PROPOSTAS, nome), 'utf8');

/** Each text in Portuguese and its proposal. */
const TEXTOS: [portugues: string, proposta: string][] = [
  ['termos.md', 'proposta-termos.en.md'],
  ['privacidade.md', 'proposta-privacidade.en.md'],
  ['consentimento-v4.md', 'proposta-consentimento-v4.en.md'],
  ['consentimento-vagas-v2.md', 'proposta-consentimento-vagas-v2.en.md'],
];

const NOMES =
  /Clio|sem-sotaque|Daniel|DB Software Solutions LTDA|Anthropic|Claude|TypeSafe|Stripe|GitHub|Google|LinkedIn|Hostinger|Corpus|CNPJ|LGPD|ANPD|API|R\$|[\w.]+@[\w.]+\w/g;

const texto = (trechos: Trecho[]) => trechos.map((t) => t.texto).join('');

/** One line per heading, paragraph or list item, in order: what a translation keeps one to one. */
function linhas(bs: Bloco[]): { tipo: string; texto: string; negritos: number }[] {
  return bs.flatMap((b) => {
    if (b.tipo === 'titulo' || b.tipo === 'secao') return [{ tipo: b.tipo, texto: b.texto, negritos: 0 }];
    const itens = b.tipo === 'lista' ? b.itens : [b.trechos];
    return itens.map((i) => ({ tipo: b.tipo, texto: texto(i), negritos: i.filter((t) => t.negrito).length }));
  });
}

/** What no translation changes, whatever the word order. */
const fixos = (t: string) => ({
  numeros: (t.match(/\d+/g) ?? []).sort(),
  nomes: (t.match(NOMES) ?? []).sort(),
});

describe.each(TEXTOS)('%s in English', (portugues, proposta) => {
  it('has the same blocks, in the same order, each with the same bold runs, numbers, names and contacts', () => {
    const resumo = (md: string) =>
      linhas(blocos(md)).map((l, i) => ({ linha: i, tipo: l.tipo, negritos: l.negritos, ...fixos(l.texto) }));
    expect(resumo(emIngles(proposta))).toEqual(resumo(emPortugues(portugues)));
  });
});
