// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

/**
 * "Teste uma linha do seu currículo", the search box of the landing: fixed
 * rules, no model, nothing sent anywhere. It finds in one résumé line, in
 * Portuguese or English, what the interview of the Clio would ask about: the
 * verb that says what you did and not what changed, the adjective in place of
 * a number, the percentage with no base, and the line with no number at all.
 * It never suggests a number: it only asks, as the Clio does.
 */

export type Achado = 'verbo' | 'porcento' | 'vago' | 'semNumero';

/** A marked stretch of the line, as offsets into it. */
export type Trecho = { inicio: number; fim: number; tipo: Exclude<Achado, 'semNumero'> };

export type Leitura = {
  trechos: Trecho[];
  /** What the Clio would ask, in order, at most one per kind and stretch; `trecho` is the text it asks about. */
  perguntas: { tipo: Achado; trecho: string }[];
};

/** Verbs and phrases that tell the task and not the result. */
const VERBOS = [
  'implementei', 'participei', 'melhorei', 'ajudei', 'auxiliei', 'trabalhei', 'desenvolvi', 'atuei',
  'colaborei', 'apoiei', 'contribuí', 'contribui', 'otimizei', 'responsável por', 'responsável pela',
  'responsável pelo', 'participação em', 'participação na', 'participação no', 'atuação em',
  'implemented', 'participated', 'improved', 'helped', 'assisted', 'worked on', 'worked with',
  'developed', 'contributed', 'supported', 'optimized', 'optimised', 'responsible for', 'involved in',
];

/** Words that stand where a number should. */
const VAGOS = [
  'significativamente', 'consideravelmente', 'drasticamente', 'bastante', 'muito', 'muitos', 'muitas',
  'diversos', 'diversas', 'vários', 'várias', 'significant', 'significantly', 'considerably', 'drastically',
  'greatly', 'various', 'several', 'multiple', 'many',
];

const letra = '\\p{L}';
function lista(palavras: string[]) {
  const alternativas = [...palavras].sort((a, b) => b.length - a.length).map((p) => p.replace(/ /g, '\\s+'));
  return new RegExp(`(?<!${letra})(?:${alternativas.join('|')})(?!${letra})`, 'giu');
}
const RE_VERBO = lista(VERBOS);
const RE_VAGO = lista(VAGOS);
const RE_PORCENTO = /~?\d+(?:[.,]\d+)?\s?%/g;
/** "de 30 para 5", "from 30 to 5", "30 → 5": a percentage next to one has its base. */
const RE_BASE = /(?:\bde|\bfrom)\s+~?[\d.,]+[^\d]{0,24}?\s(?:para|to)\s+~?[\d.,]+|[\d.,]+\s*(?:→|->)\s*~?[\d.,]+/iu;
/**
 * Whether the line has a number that measures something: any number, except a
 * year, or a version after a capitalized name (Java 17, Python 3). A
 * capitalized word that opens the line is a verb ("Atendi 30 clientes").
 */
function temNumero(linha: string): boolean {
  for (const m of linha.matchAll(/(?<![\d.,])\d[\d.,]*/g)) {
    if (/^(?:19|20)\d\d$/.test(m[0])) continue;
    const nome = linha.slice(0, m.index).match(/(^|\s)\p{Lu}[\p{L}+#.]*\s?$/u);
    if (nome && nome.index! + nome[1].length > 0) continue;
    return true;
  }
  return false;
}

function achar(linha: string, re: RegExp, tipo: Trecho['tipo']): Trecho[] {
  return [...linha.matchAll(re)].map((m) => ({ inicio: m.index, fim: m.index + m[0].length, tipo }));
}

export function lerLinha(entrada: string): Leitura {
  const linha = entrada;
  const verbos = achar(linha, RE_VERBO, 'verbo');
  const vagos = achar(linha, RE_VAGO, 'vago');
  const porcentos = RE_BASE.test(linha) ? [] : achar(linha, RE_PORCENTO, 'porcento');

  // the first wins where two overlap
  const trechos: Trecho[] = [];
  for (const t of [...verbos, ...porcentos, ...vagos]) {
    if (!trechos.some((u) => t.inicio < u.fim && u.inicio < t.fim)) trechos.push(t);
  }
  trechos.sort((a, b) => a.inicio - b.inicio);

  const perguntas: Leitura['perguntas'] = [];
  const vistos = new Set<string>();
  for (const tipo of ['verbo', 'porcento', 'vago'] as const) {
    for (const t of trechos.filter((u) => u.tipo === tipo)) {
      const trecho = linha.slice(t.inicio, t.fim);
      const chave = `${tipo}:${trecho.toLowerCase()}`;
      if (vistos.has(chave)) continue;
      vistos.add(chave);
      perguntas.push({ tipo, trecho });
    }
  }
  if (!temNumero(linha)) perguntas.push({ tipo: 'semNumero', trecho: '' });

  return { trechos, perguntas: perguntas.slice(0, 4) };
}
