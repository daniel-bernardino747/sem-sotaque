// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

/** How a screen names what is in the Corpus. Nothing is made up or translated. */
import type { Affiliation } from '@/db';

const MAX_NOME = 90;

/** An Accomplishment's name: its first original line or, without one, the start of its statement. */
export function nomeDoAccomplishment(enunciado: string, originais: string[]): string {
  const texto = originais[0] ?? enunciado;
  return texto.length > MAX_NOME ? `${texto.slice(0, MAX_NOME - 1).trimEnd()}…` : texto;
}

/** A confidential one is named by its public description, which the database requires. */
export function nomeDaAffiliation(a: Pick<Affiliation, 'organizacao' | 'confidencial' | 'descricaoPublica'>): string | null {
  return a.confidencial ? a.descricaoPublica : a.organizacao;
}

/** A list marker the old résumé carried ("- ", "• ") is layout, not the line. */
export const semMarcador = (linha: string) => linha.replace(/^\s*[-–•*]\s+/, '');
