// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';

import type { AccomplishmentDoCorpus, Affiliation, Corpus } from '@/db';

import { montarZoom, SEM_EXPERIENCIA } from './zoom';

const QUANDO = new Date('2026-01-01T00:00:00Z');

const empresa = (id: string, over: Partial<Affiliation> = {}): Affiliation => ({
  id, sessaoId: 's', organizacao: `Empresa ${id}`, cargo: 'Dev', tipo: 'emprego', anoConclusao: null, cursando: false,
  periodoOriginal: null, periodoInicio: null, periodoFim: null, stack: [], confidencial: false, descricaoPublica: null,
  periodoConfirmado: false, pulado: false, ordem: 0, createdAt: QUANDO, atualizadoEm: QUANDO, ...over,
});

const historia = (id: string, affiliationId: string | null, over: Partial<AccomplishmentDoCorpus> = {}): AccomplishmentDoCorpus => ({
  id, sessaoId: 's', affiliationId, tipo: 'engineering', enunciado: `O que aconteceu em ${id}.`, importanciaParaPessoa: null,
  data: null, pulado: false, forca: null, adiado: false, adiadoVoltou: false, ordem: 0, createdAt: QUANDO, atualizadoEm: QUANDO,
  affiliation: null, metrics: [], rascunho: true, ...over,
});

/** A Corpus as `corpusDaSessao` gives it: the stories in the order they were created. */
const corpus = (affiliations: Affiliation[], accomplishments: AccomplishmentDoCorpus[] = []): Corpus => ({ affiliations, accomplishments });

const zoom = (c: Corpus, resto: Partial<Parameters<typeof montarZoom>[0]> = {}) => montarZoom({ corpus: c, linhas: [], selection: null, ...resto });
const ids = (lista: { id: string }[]) => lista.map((x) => x.id);

describe('the career', () => {
  it('goes from the most recent experience to the oldest, whatever the order they were told in', () => {
    const z = zoom(
      corpus([
        empresa('antiga', { periodoInicio: '2016-02', periodoFim: '2018-01' }),
        empresa('atual', { periodoInicio: '2021-05', periodoConfirmado: true }),
        empresa('sem-data'),
        empresa('do-meio', { periodoOriginal: '2018 – 2020' }),
        empresa('atual-no-curriculo', { periodoOriginal: 'Jun 2023 – Present' }),
        empresa('recente', { periodoInicio: '2020-03', periodoFim: '2021-04' }),
      ]),
    );
    expect(ids(z.carreira)).toEqual(['atual-no-curriculo', 'atual', 'recente', 'do-meio', 'antiga', 'sem-data']);
  });

  it('says the years it knows, and never guesses that a job is current', () => {
    const periodo = (a: Partial<Affiliation>) => zoom(corpus([empresa('a', a)])).carreira[0].periodo;
    expect(periodo({ periodoInicio: '2016-02', periodoFim: '2018-01' })).toEqual({ de: '2016', ate: '2018' });
    expect(periodo({ periodoInicio: '2021-05', periodoConfirmado: true })).toEqual({ de: '2021', ate: 'hoje' });
    expect(periodo({ periodoInicio: '2021-05' })).toEqual({ de: '2021', ate: null });
    expect(periodo({ periodoInicio: '2021-05', periodoOriginal: 'mai 2021 - 2023' })).toEqual({ de: '2021', ate: '2023' });
    expect(periodo({ periodoOriginal: '2019 - atual' })).toEqual({ de: '2019', ate: 'hoje' });
    expect(periodo({ periodoOriginal: '2019' })).toEqual({ de: '2019', ate: null });
    expect(periodo({ periodoFim: '2019-04' })).toEqual({ de: null, ate: '2019' });
    expect(periodo({})).toEqual({ de: null, ate: null });
  });

  it('shows the skipped ones too, and calls skipped only a job the person skipped with no story', () => {
    const z = zoom(
      corpus(
        [
          empresa('pulada', { pulado: true }),
          empresa('com-historia', { pulado: true }),
          empresa('sem-historia'),
          empresa('curso', { tipo: 'curso_livre', pulado: true }),
        ],
        [historia('h', 'com-historia')],
      ),
    );
    expect(ids(z.carreira)).toEqual(['pulada', 'com-historia', 'sem-historia']);
    expect(z.carreira.map((e) => e.pulada)).toEqual([true, false, false]);
    // The import skips a course by itself: the person did not.
    expect(z.formacao.map((e) => e.pulada)).toEqual([false]);
  });

  it('loses nothing: education is a list of its own, and so are the stories outside any experience', () => {
    const z = zoom(
      corpus(
        [
          empresa('loja'),
          empresa('tecnico', { tipo: 'tecnico', anoConclusao: 2014 }),
          empresa('faculdade', { tipo: 'graduacao', anoConclusao: 2028, cursando: true }),
        ],
        [historia('na-loja', 'loja'), historia('tcc', 'faculdade'), historia('palestra', null), historia('orfa', 'apagada')],
      ),
    );
    expect(ids(z.carreira)).toEqual(['loja']);
    expect(ids(z.formacao)).toEqual(['faculdade', 'tecnico']);
    expect(z.formacao.map((e) => e.conclusao)).toEqual([{ ano: 2028, previsto: true }, { ano: 2014, previsto: false }]);
    expect(z.soltas?.id).toBe(SEM_EXPERIENCIA);
    expect(ids(z.soltas!.historias)).toEqual(['palestra', 'orfa']);
    const todas = [...z.carreira, ...z.formacao, z.soltas!].flatMap((e) => ids(e.historias));
    expect(todas.sort()).toEqual(['na-loja', 'orfa', 'palestra', 'tcc']);
    expect(zoom(corpus([empresa('loja')])).soltas).toBeNull();
  });
});
