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

/** Where the stories outside any experience are, in place of an Affiliation's id. */
export const SEM_EXPERIENCIA = 'outras';

/** The colours of the lines (zoom.css). */
export const CORES = 7;

export interface Historia {
  id: string;
  /** From 1, in the order the stories of its experience were created. Never follows the strength. */
  numero: number;
  /** From 1 to `CORES`, by the number: past the last colour, they repeat. */
  cor: number;
  /** Its lines in the version, in English. Usually one (`checarUmBulletPorFonte`), or none. */
  bullets: string[];
}

export interface Experiencia {
  /** The Affiliation's id, or `SEM_EXPERIENCIA`. */
  id: string;
  /** The years, as far as they are known. `hoje`: current. */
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

const HOJE = 'hoje';

/** The years of the period. "Current" only when the person confirmed it, or their résumé says it. */
function periodoDe(a: Affiliation): Experiencia['periodo'] {
  const anos = a.periodoOriginal?.match(/\b(?:19|20)\d{2}\b/g) ?? [];
  const atualNoCurriculo = /atual|present|hoje|momento/i.test(a.periodoOriginal ?? '');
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
export function montarZoom({ corpus, selection }: { corpus: Corpus; linhas: LinhaOriginal[]; selection: Selection | null }): Zoom {
  const bullets = bulletsPorFonte(selection);

  /** `doLugar` in the order created, as the Corpus comes. */
  const historiasDe = (doLugar: AccomplishmentDoCorpus[]): Historia[] =>
    doLugar
      .map((a, i) => ({
        forca: peso(a),
        historia: { id: a.id, numero: i + 1, cor: (i % CORES) + 1, bullets: bullets.get(a.id) ?? [] },
      }))
      .sort((x, y) => y.forca - x.forca || Number(y.historia.bullets.length > 0) - Number(x.historia.bullets.length > 0))
      .map((x) => x.historia);
  const contarBullets = (historias: Historia[]) => historias.reduce((n, h) => n + h.bullets.length, 0);

  const experiencias = corpus.affiliations.map((a) => {
    const historias = historiasDe(corpus.accomplishments.filter((x) => x.affiliationId === a.id));
    const emprego = a.tipo === 'emprego';
    const experiencia: Experiencia = {
      id: a.id,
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
      ? { id: SEM_EXPERIENCIA, periodo: { de: null, ate: null }, conclusao: null, pulada: false, bullets: contarBullets(soltas), historias: soltas }
      : null,
  };
}
