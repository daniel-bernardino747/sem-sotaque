// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

/**
 * The three levels of the Currículo area (V11, V26): the career, an
 * experience and a story, as a metro map with zoom. It only arranges what is
 * already saved: it writes nothing, calls no model and makes up no text.
 */
import { peso } from '@/avaliador/plano';
import type { AccomplishmentDoCorpus, Affiliation, Corpus, LinhaOriginal } from '@/db';
import { ehStack } from '@/geracao/checagens';
import type { Selection } from '@/render';

import { nomeDaAffiliation, nomeDoAccomplishment, semMarcador } from './nomes';

/** Where the stories outside any experience are, in place of an Affiliation's id. */
export const SEM_EXPERIENCIA = 'outras';

/** The colours of the lines (zoom.css). */
export const CORES = 7;

/** The `ate` of a current job. */
export const HOJE = 'hoje';

type Metric = AccomplishmentDoCorpus['metrics'][number];

/** A saved result (`metrics`). */
export interface Ponto {
  id: string;
  texto: string;
  /** The text as it fits under the point. */
  rotulo: string;
  /** `qualitativo` has no number, so it never looks like one. */
  origem: Metric['origem'];
}

export interface Historia {
  id: string;
  nome: string;
  /** The whole statement, as the Corpus has it. */
  enunciado: string;
  /** Its lines in the résumé the person sent. */
  originais: string[];
  /** From 1, in the order the stories of its experience were created. Never follows the strength. */
  numero: number;
  /** From 1 to `CORES`, by the number: past the last colour, they repeat. */
  cor: number;
  /** Its lines in the version, in English. Usually one (`checarUmBulletPorFonte`), or none. */
  bullets: string[];
  /** Empty when it has no result yet. */
  pontos: Ponto[];
}

export interface Experiencia {
  /** The Affiliation's id, or `SEM_EXPERIENCIA`. */
  id: string;
  /** Null only for `SEM_EXPERIENCIA`. A confidential one's is its public description. */
  nome: string | null;
  /** The role, or the course. */
  cargo: string | null;
  /** The years, as far as they are known. `ate` is `HOJE` for a current one. */
  periodo: { de: string | null; ate: string | null };
  /** A degree or a course: the year it ended, or is expected to. */
  conclusao: { ano: number; previsto: boolean } | null;
  /** A job the person skipped, with no story. The import skips a course by itself. */
  pulada: boolean;
  /** How many bullets its stories have. */
  bullets: number;
  /** The strongest first; on a tie, the one with a bullet, then the one created first. */
  historias: Historia[];
}

export interface Zoom {
  /** The jobs, the most recent first. */
  carreira: Experiencia[];
  /** Degrees and courses, the most recent first. */
  formacao: Experiencia[];
  /** The stories outside any experience, if there are any. */
  soltas: Experiencia | null;
}

// ---- the points of a line -------------------------------------------------------

/** How many points of a line show where `cabem` fit: with more, the last place is the "+N". */
export const quantosNaLinha = (total: number, cabem: number) => (total <= cabem ? total : cabem - 1);

/** About three or four rows under a point of a phone, which is some 75 px wide. */
const MAX_ROTULO = 28;
/** A longer word with a number does not fit that width. Without a number, the CSS ends it with "…". */
const MAX_NUMERO = 9;

/** Digits, or a sign ("R$", "~", "→"): what comes next may be part of the same number. */
const PEDE_O_RESTO = /(?:\d|[^\p{L}\d])$/u;
/** "2 a 3": the middle of a range. */
const MEIO_DA_FAIXA = /^(?:a|e|ou|por)$/i;

/**
 * A result's text as it fits under its point: whole words, then "…". A number
 * is never cut short, nor parted from what comes after it: "R$ 50" is not
 * "R$ 50 mil". The whole text is in the story.
 */
export function rotuloDoPonto(texto: string): string {
  // An arrow parts two numbers: "120ms→45ms" is two words that fit, not one that does not.
  const palavras = texto.replace(/\s*(?:→|->)\s*/g, ' → ').trim().split(/\s+/);
  const cabem: string[] = [];
  for (const palavra of palavras) {
    if ([...cabem, palavra].join(' ').length > MAX_ROTULO) break;
    if (/\d/.test(palavra) && palavra.length > MAX_NUMERO) break;
    cabem.push(palavra);
  }
  if (cabem.length === palavras.length) return cabem.join(' ');
  while (cabem.length) {
    const ultima = cabem.at(-1)!;
    const naFaixa = MEIO_DA_FAIXA.test(ultima) && /\d$/.test(cabem.at(-2) ?? '');
    if (!naFaixa && !PEDE_O_RESTO.test(ultima)) break;
    cabem.pop();
  }
  return `${cabem.join(' ')}…`;
}

/** "~" is an estimate's sign (V13), and some were saved without it. */
const comTil = (texto: string) => (texto.includes('~') ? texto : `~ ${texto}`);

function pontoDe({ id, texto, origem }: Metric): Ponto {
  const rotulo = rotuloDoPonto(texto);
  return origem === 'estimado' ? { id, texto: comTil(texto), rotulo: comTil(rotulo), origem } : { id, texto, rotulo, origem };
}

// ---- the numbers of a bullet ---------------------------------------------------

/** A piece of a bullet; a number with an origin is marked as one (V13, V27). */
export interface Trecho {
  texto: string;
  origem?: Exclude<Ponto['origem'], 'qualitativo'>;
}

/** A number as written: "12", "10,000", "1.5", "3k", "20 mil". */
const NUMERO_ESCRITO = /\d+(?:[.,]\d+)*(?:\s?(?:k|mil|mi|milh(?:ão|ões)|million)\b)?/giu;

const VEZES: Record<string, number> = { k: 1e3, mil: 1e3, mi: 1e6, milhão: 1e6, milhões: 1e6, million: 1e6 };

/**
 * What a number is worth, whatever the language: a separator before three
 * digits parts thousands ("10.000", "10,000"), any other is the decimal
 * one ("1,5", "1.5").
 */
function valorDe(escrito: string): number {
  const [, digitos, palavra] = escrito.match(/^([\d.,]+)\s?(\p{L}*)$/u)!;
  const partes = digitos.split(/([.,])/);
  let texto = partes[0];
  for (let i = 2; i < partes.length; i += 2) texto += partes[i].length === 3 ? partes[i] : `.${partes[i]}`;
  return Number(texto) * (VEZES[palavra.toLowerCase()] ?? 1);
}

/** The numbers a text says, with what each is worth. */
const numerosDe = (texto: string) =>
  [...texto.matchAll(NUMERO_ESCRITO)].map((m) => ({ escrito: m[0], inicio: m.index, valor: valorDe(m[0]) }));

/**
 * A bullet in pieces, with each number a saved result says marked in the
 * look of its origin. A number no result has stays as it is: a mark says
 * where it came from.
 */
export function marcarBullet(bullet: string, pontos: Ponto[]): Trecho[] {
  const origens = new Map<number, Trecho['origem']>();
  for (const p of pontos) {
    if (p.origem === 'qualitativo') continue;
    for (const { valor } of numerosDe(p.texto)) if (!origens.has(valor)) origens.set(valor, p.origem);
  }
  const trechos: Trecho[] = [];
  let ate = 0;
  for (const { escrito, inicio, valor } of numerosDe(bullet)) {
    const origem = origens.get(valor);
    if (!origem) continue;
    if (inicio > ate) trechos.push({ texto: bullet.slice(ate, inicio) });
    trechos.push({ texto: escrito, origem });
    ate = inicio + escrito.length;
  }
  if (ate < bullet.length) trechos.push({ texto: bullet.slice(ate) });
  return juntar(trechos);
}

/** The results with a number that none of the story's bullets says (V27). */
export function foraDoBullet(bullets: string[], pontos: Ponto[]): Ponto[] {
  const ditos = new Set(bullets.flatMap((b) => numerosDe(b).map((n) => n.valor)));
  return pontos.filter((p) => {
    const numeros = p.origem === 'qualitativo' ? [] : numerosDe(p.texto);
    return numeros.length > 0 && !numeros.some((n) => ditos.has(n.valor));
  });
}

/** "5–7" is one number, and an estimate's "~" is part of it (V13). */
function juntar(trechos: Trecho[]): Trecho[] {
  const juntos: Trecho[] = [];
  for (const t of trechos) {
    const antes = juntos.at(-1);
    const doisAntes = juntos.at(-2);
    if (t.origem && antes && !antes.origem && doisAntes?.origem === t.origem && /^\s?[–-]\s?$/.test(antes.texto)) {
      juntos.pop();
      doisAntes.texto += antes.texto + t.texto;
      continue;
    }
    const sinal = t.origem === 'estimado' && antes && !antes.origem ? antes.texto.match(/~\s?$/)?.[0] : undefined;
    if (sinal) {
      antes!.texto = antes!.texto.slice(0, -sinal.length);
      if (!antes!.texto) juntos.pop();
      juntos.push({ texto: sinal + t.texto, origem: t.origem });
      continue;
    }
    juntos.push({ ...t });
  }
  return juntos;
}

// ---- the dates of an experience --------------------------------------------------

/** The years of the period. "Current" only when the person confirmed it, or their résumé says it. */
function periodoDe(a: Affiliation): Experiencia['periodo'] {
  const anos = a.periodoOriginal?.match(/\b(?:19|20)\d{2}\b/g) ?? [];
  const atualNoCurriculo = /atual|present|current|hoje|momento|\bnow\b/i.test(a.periodoOriginal ?? '');
  const de = a.periodoInicio?.slice(0, 4) ?? anos[0] ?? null;
  if (a.periodoFim) return { de, ate: a.periodoFim.slice(0, 4) };
  if (de && ((a.periodoInicio && a.periodoConfirmado) || atualNoCurriculo)) return { de, ate: HOJE };
  return { de, ate: anos.length > 1 ? anos.at(-1)! : null };
}

/** When it ended, then when it started, to compare as text. Without the month, a year ends in December. */
function quando(a: Affiliation, e: Experiencia): [string, string] {
  const { de, ate } = e.periodo;
  const inicio = a.periodoInicio ?? (de ? `${de}-01` : '');
  if (e.conclusao) return [`${e.conclusao.ano}-12`, inicio];
  if (ate === HOJE) return ['9999-12', inicio];
  return [a.periodoFim ?? (ate ? `${ate}-12` : inicio), inicio];
}

// ---- the three levels ------------------------------------------------------------

/** Each Accomplishment's bullets in a version. The stack line names one too, but is not a bullet. */
function bulletsPorFonte(selection: Selection | null): Map<string, string[]> {
  const porFonte = new Map<string, string[]>();
  for (const e of selection?.sections.flatMap((s) => s.groups.flatMap((g) => g.entries)) ?? []) {
    if (!ehStack(e)) porFonte.set(e.source, [...(porFonte.get(e.source) ?? []), e.text]);
  }
  return porFonte;
}

/**
 * `selection` is the newest **delivered** version of the general résumé, or
 * null: never one still running or failed, nor a Vaga's (`curriculoEntregue`).
 */
export function montarZoom({ corpus, linhas, selection }: { corpus: Corpus; linhas: LinhaOriginal[]; selection: Selection | null }): Zoom {
  const bullets = bulletsPorFonte(selection);

  /** `doLugar` in the order created, as the Corpus comes. */
  const historiasDe = (doLugar: AccomplishmentDoCorpus[]): Historia[] =>
    doLugar
      .map((a, i) => {
        const originais = linhas.filter((l) => l.accomplishmentId === a.id).map((l) => semMarcador(l.texto));
        const historia: Historia = {
          id: a.id,
          nome: nomeDoAccomplishment(a.enunciado, originais),
          enunciado: a.enunciado,
          originais: [...new Set(originais)],
          numero: i + 1,
          cor: (i % CORES) + 1,
          bullets: bullets.get(a.id) ?? [],
          pontos: a.metrics.map(pontoDe),
        };
        return { forca: peso(a), historia };
      })
      .sort((x, y) => y.forca - x.forca || Number(y.historia.bullets.length > 0) - Number(x.historia.bullets.length > 0))
      .map((x) => x.historia);
  const contarBullets = (historias: Historia[]) => historias.reduce((n, h) => n + h.bullets.length, 0);

  const experiencias = corpus.affiliations.map((a) => {
    const historias = historiasDe(corpus.accomplishments.filter((x) => x.affiliationId === a.id));
    const emprego = a.tipo === 'emprego';
    const experiencia: Experiencia = {
      id: a.id,
      nome: nomeDaAffiliation(a),
      cargo: a.cargo.trim() || null,
      periodo: periodoDe(a),
      conclusao: !emprego && a.anoConclusao ? { ano: a.anoConclusao, previsto: a.cursando } : null,
      pulada: emprego && a.pulado && historias.length === 0,
      bullets: contarBullets(historias),
      historias,
    };
    return { emprego, experiencia, quando: quando(a, experiencia) };
  });
  // The sort is stable: with the same dates, or none, the order the person gave stays.
  experiencias.sort((x, y) => y.quando[0].localeCompare(x.quando[0]) || y.quando[1].localeCompare(x.quando[1]));

  const conhecidas = new Set(corpus.affiliations.map((a) => a.id));
  const soltas = historiasDe(corpus.accomplishments.filter((a) => !a.affiliationId || !conhecidas.has(a.affiliationId)));
  return {
    carreira: experiencias.filter((x) => x.emprego).map((x) => x.experiencia),
    formacao: experiencias.filter((x) => !x.emprego).map((x) => x.experiencia),
    soltas: soltas.length
      ? {
          id: SEM_EXPERIENCIA,
          nome: null,
          cargo: null,
          periodo: { de: null, ate: null },
          conclusao: null,
          pulada: false,
          bullets: contarBullets(soltas),
          historias: soltas,
        }
      : null,
  };
}
