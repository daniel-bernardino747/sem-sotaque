// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';

import type { AccomplishmentDoCorpus, Affiliation, Corpus } from '@/db';

import type { Selection } from '@/render';

import { CORES, montarZoom, SEM_EXPERIENCIA } from './zoom';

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

/** A version with these lines: [source, text], and the label of a stack line. */
const versao = (...linhas: [string, string, string?][]): Selection => ({
  version: 3, language: 'en', targetRole: 'Backend Engineer',
  header: { name: 'Ada Fixture', location: 'Recife, Brazil', email: 'ada@example.com', links: [] },
  sections: [{ title: 'Experience', groups: [{ entries: linhas.map(([source, text, label]) => ({ source, text, ...(label ? { label } : {}) })) }] }],
}) as Selection;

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

describe('an experience', () => {
  const linhasDe = (historias: AccomplishmentDoCorpus[], selection: Selection | null = null) =>
    zoom(corpus([empresa('loja')], historias), { selection }).carreira[0].historias;

  it('has its stories by strength; on a tie, first the one with a bullet, then the one created first', () => {
    const historias = [
      historia('fraca', 'loja', { forca: 'fraco' }),
      historia('forte-1', 'loja', { forca: 'forte' }),
      historia('forte-2', 'loja', { forca: 'forte' }),
      historia('forte-3', 'loja', { forca: 'forte' }),
    ];
    expect(ids(linhasDe(historias, versao(['forte-3', 'Cut costs.'])))).toEqual(['forte-3', 'forte-1', 'forte-2', 'fraca']);
  });

  it('places a story not judged yet with the medium ones, as the coverage weighs it', () => {
    const historias = [
      historia('fraca', 'loja', { forca: 'fraco' }),
      historia('sem-forca', 'loja'),
      historia('media', 'loja', { forca: 'medio' }),
      historia('forte', 'loja', { forca: 'forte' }),
    ];
    expect(ids(linhasDe(historias))).toEqual(['forte', 'sem-forca', 'media', 'fraca']);
    expect(ids(linhasDe(historias, versao(['media', 'Built it.'])))).toEqual(['forte', 'media', 'sem-forca', 'fraca']);
  });

  it("takes each story's bullet from the version by its source, never its stack line", () => {
    const historias = [historia('com', 'loja'), historia('so-stack', 'loja'), historia('fora', 'loja')];
    const s = versao(['com', 'Cut the wait to 25 minutes.'], ['so-stack', 'Go, Kafka.', 'Tech stack']);
    expect(Object.fromEntries(linhasDe(historias, s).map((h) => [h.id, h.bullets]))).toEqual({
      com: ['Cut the wait to 25 minutes.'],
      'so-stack': [],
      fora: [],
    });
    expect(linhasDe(historias).flatMap((h) => h.bullets)).toEqual([]);
  });

  it('counts the bullets of its stories', () => {
    const z = zoom(corpus([empresa('loja')], [historia('a', 'loja'), historia('b', 'loja')]), { selection: versao(['a', 'Did it.']) });
    expect(z.carreira[0].bullets).toBe(1);
  });

  it('numbers and colours its stories as they were created, whatever their strength or bullet', () => {
    const marcas = (historias: AccomplishmentDoCorpus[], s: Selection | null = null) =>
      Object.fromEntries(linhasDe(historias, s).map((h) => [h.id, [h.numero, h.cor]]));
    const antes = [historia('a', 'loja', { forca: 'forte' }), historia('b', 'loja', { forca: 'fraco' }), historia('c', 'loja')];
    const depois = [historia('a', 'loja', { forca: 'fraco' }), historia('b', 'loja', { forca: 'forte' }), historia('c', 'loja', { forca: 'forte' })];
    expect(marcas(antes)).toEqual({ a: [1, 1], b: [2, 2], c: [3, 3] });
    expect(marcas(depois, versao(['c', 'Built it.']))).toEqual(marcas(antes));
  });

  it('starts the numbers again in each experience', () => {
    const z = zoom(corpus([empresa('x'), empresa('y')], [historia('x1', 'x'), historia('y1', 'y'), historia('x2', 'x'), historia('solta', null)]));
    expect(z.carreira.map((e) => e.historias.map((h) => [h.id, h.numero]))).toEqual([[['x1', 1], ['x2', 2]], [['y1', 1]]]);
    expect(z.soltas!.historias[0].numero).toBe(1);
  });

  it('with more stories than colours, repeats the colours, never a number', () => {
    const linhas = linhasDe(Array.from({ length: CORES + 2 }, (_, i) => historia(`h${i}`, 'loja')));
    expect(linhas.map((h) => h.numero)).toEqual(Array.from({ length: CORES + 2 }, (_, i) => i + 1));
    expect(linhas.map((h) => h.cor)).toEqual([...Array.from({ length: CORES }, (_, i) => i + 1), 1, 2]);
  });
});
