// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';

import type { AccomplishmentDoCorpus, Affiliation, Corpus, LinhaOriginal } from '@/db';

import type { Selection } from '@/render';

import { CORES, foraDoBullet, marcarBullet, montarZoom, quantosNaLinha, rotuloDoPonto, SEM_EXPERIENCIA, type Ponto, type Trecho } from './zoom';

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
    expect(periodo({ periodoOriginal: 'Jan 2019 – Current' })).toEqual({ de: '2019', ate: 'hoje' });
    expect(periodo({ periodoInicio: '2019-01', periodoOriginal: 'Jan 2019 - now' })).toEqual({ de: '2019', ate: 'hoje' });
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

const linha = (accomplishmentId: string, texto: string): LinhaOriginal => ({
  id: `l-${texto}`, sessaoId: 's', texto, affiliationId: null, accomplishmentId, createdAt: QUANDO,
});
type Metric = AccomplishmentDoCorpus['metrics'][number];
const resultado = (texto: string, origem: Metric['origem'] = 'afirmado'): Metric => ({
  id: `m-${texto}`, accomplishmentId: 'h', texto, valores: [], origem, ancora: origem === 'estimado' ? 'Quantos por dia?' : null,
  confirmadoEm: null, createdAt: QUANDO, atualizadoEm: QUANDO,
});

describe('a story', () => {
  const abrir = (h: AccomplishmentDoCorpus, linhas: LinhaOriginal[] = []) =>
    zoom(corpus([empresa('loja')], [h]), { linhas }).carreira[0].historias[0];

  it('is named by its first original line or, without one, by the start of its statement', () => {
    const h = historia('h', 'loja', { enunciado: 'A fila de boletos atrasava.' });
    expect(abrir(h, [linha('outra', 'De outra.'), linha('h', '- Refiz a fila.'), linha('h', 'E os testes.')])).toMatchObject({
      nome: 'Refiz a fila.',
      originais: ['Refiz a fila.', 'E os testes.'],
    });
    expect(abrir(h)).toMatchObject({ nome: 'A fila de boletos atrasava.', originais: [] });
  });

  it('cuts a long name as the offer to stop does, and keeps the whole text', () => {
    const enunciado = 'x'.repeat(120);
    expect(abrir(historia('h', 'loja', { enunciado }))).toMatchObject({ nome: `${'x'.repeat(89)}…`, enunciado });
    expect(abrir(historia('h', 'loja', { enunciado: 'x'.repeat(90) })).nome).toBe('x'.repeat(90));
  });

  it('shows the same original line only once', () => {
    expect(abrir(historia('h', 'loja'), [linha('h', 'Refiz a fila.'), linha('h', '• Refiz a fila.')]).originais).toEqual(['Refiz a fila.']);
  });

  it('has its saved results as points, in order, each with its origin, and none when there is none', () => {
    const metrics = [resultado('4h → 25min'), resultado('~30 chamados por mês', 'estimado'), resultado('O time adotou', 'qualitativo')];
    expect(abrir(historia('h', 'loja', { metrics })).pontos.map((p) => [p.texto, p.origem])).toEqual([
      ['4h → 25min', 'afirmado'],
      ['~30 chamados por mês', 'estimado'],
      ['O time adotou', 'qualitativo'],
    ]);
    expect(abrir(historia('h', 'loja')).pontos).toEqual([]);
  });

  it('an estimate always has its "~", even if it was saved without one (V13)', () => {
    const metrics = [resultado('30 por mês', 'estimado'), resultado('de ~2 h para 20 min', 'estimado'), resultado('30 por dia')];
    expect(abrir(historia('h', 'loja', { metrics })).pontos.map((p) => p.texto)).toEqual(['~ 30 por mês', 'de ~2 h para 20 min', '30 por dia']);
    // Cut before its "~", the label still has one.
    const longo = resultado('Os atrasos no fechamento do mês caíram ~30 vezes', 'estimado');
    expect(abrir(historia('h', 'loja', { metrics: [longo] })).pontos[0].rotulo).toMatch(/^~ Os atrasos no .*…$/);
  });
});

describe("a company's name", () => {
  it('is the public description when confidential, as on the other screens, and the real name is in no level', () => {
    const z = zoom(
      corpus(
        [
          empresa('banco', { organizacao: 'Banco Inventado', confidencial: true, descricaoPublica: 'Um banco digital' }),
          empresa('loja', { organizacao: 'Loja Inventada', descricaoPublica: 'Uma loja' }),
        ],
        [historia('h', 'banco')],
      ),
      { linhas: [{ ...linha('h', 'Refiz a fila.'), affiliationId: 'banco' }] },
    );
    expect(z.carreira.map((e) => e.nome)).toEqual(['Um banco digital', 'Loja Inventada']);
    expect(JSON.stringify(z)).not.toContain('Banco Inventado');
  });

  it("stays as it is in the person's own words, which no screen changes", () => {
    const banco = empresa('banco', { organizacao: 'Banco Inventado', confidencial: true, descricaoPublica: 'Um banco digital' });
    const z = zoom(corpus([banco], [historia('h', 'banco', { enunciado: 'No Banco Inventado, refiz a fila.' })]));
    expect(z.carreira[0].nome).toBe('Um banco digital');
    expect(z.carreira[0].historias[0].enunciado).toBe('No Banco Inventado, refiz a fila.');
  });
});

describe('the points of a line', () => {
  it.each([
    [0, 4, 0], [1, 4, 1], [4, 4, 4], [5, 4, 3], [30, 4, 3], [8, 8, 8], [9, 8, 7],
  ])('%i points where %i fit: %i show, and "+N" takes the last place', (total, cabem, mostra) => {
    expect(quantosNaLinha(total, cabem)).toBe(mostra);
  });

  it.each([
    ['4h → 25min', '4h → 25min'],
    // An arrow parts two numbers, with or without spaces around it.
    ['120ms→45ms', '120ms → 45ms'],
    ['30min->5min por ficha', '30min → 5min por ficha'],
    ['O time inteiro adotou o processo novo', 'O time inteiro adotou o…'],
    // The rest of a number is never cut off: "R$ 50" is not "R$ 50 mil".
    ['Barrou em fraudes um total de R$ 50 mil', 'Barrou em fraudes um total…'],
    ['Passou a processar de 2 a 3 milhões', 'Passou a processar de…'],
    ['Os boletos caíram para 25 minutos', 'Os boletos caíram para…'],
    // Nor is a number split to fit: the story has it whole.
    ['Economia de R$1.200.000,00 ao ano', 'Economia de…'],
    ['R$1.200.000,00 ao ano', '…'],
  ])('the label of "%s" is "%s"', (texto, rotulo) => {
    expect(rotuloDoPonto(texto)).toBe(rotulo);
  });
});

describe('the numbers of a bullet', () => {
  let n = 0;
  const ponto = (texto: string, origem: Ponto['origem'] = 'afirmado'): Ponto => ({ id: `p${++n}`, texto, rotulo: texto, origem });
  /** The bullet as read: [said by the person], {estimated with them}. */
  const ler = (trechos: Trecho[]) =>
    trechos.map((t) => (t.origem === 'afirmado' ? `[${t.texto}]` : t.origem === 'estimado' ? `{${t.texto}}` : t.texto)).join('');

  it('marks a saved number where the bullet says it, in the look of its origin', () => {
    const bullet = 'Built a dashboard with 12 reports, saving 4 h a week.';
    expect(ler(marcarBullet(bullet, [ponto('12 relatórios'), ponto('~4 h por semana', 'estimado')]))).toBe(
      'Built a dashboard with [12] reports, saving {4} h a week.',
    );
  });

  // The results are saved in Portuguese and the bullet is in English.
  it.each([
    ['10.000 leads', 'Sent to 10,000 leads.', 'Sent to [10,000] leads.'],
    ['20 mil clientes', 'Emailed 20,000 customers.', 'Emailed [20,000] customers.'],
    ['R$ 3 mil por mês', 'Saved R$3k a month.', 'Saved R$[3k] a month.'],
    ['1,5 h por dia', 'Saved 1.5 h a day.', 'Saved [1.5] h a day.'],
  ])('a result "%s" marks the same number written another way in "%s"', (texto, bullet, lido) => {
    expect(ler(marcarBullet(bullet, [ponto(texto)]))).toBe(lido);
  });

  it('marks a range as one, and an estimate with its "~"', () => {
    const bullet = 'Cut a nightly send from ~40 to 8–10 min, and from 3 to 2 servers.';
    expect(ler(marcarBullet(bullet, [ponto('~ 40 → 8–10 min', 'estimado'), ponto('3 → 2 servidores')]))).toBe(
      'Cut a nightly send from {~40} to {8–10} min, and from [3] to [2] servers.',
    );
  });

  it('leaves a number no result has, a number inside another and a result with no number unmarked', () => {
    const bullet = 'Moved 150 jobs to 15 queues in 3 weeks, and the team adopted it.';
    expect(ler(marcarBullet(bullet, [ponto('15 filas'), ponto('O time adotou', 'qualitativo')]))).toBe(
      'Moved 150 jobs to [15] queues in 3 weeks, and the team adopted it.',
    );
    expect(marcarBullet(bullet, [])).toEqual([{ texto: bullet }]);
  });

  it('takes the origin of the first result that says a number', () => {
    expect(ler(marcarBullet('Served 30 users.', [ponto('~30 usuários', 'estimado'), ponto('30 usuários')]))).toBe('Served {30} users.');
  });

  it('lists the results with a number that no bullet of the story says, and never one with no number', () => {
    const pontos = [ponto('12 relatórios'), ponto('~4 h por semana', 'estimado'), ponto('30 usuários'), ponto('Adotado pelo time', 'qualitativo')];
    const bullets = ['Built 12 reports.', 'Saved 4 h a week.'];
    expect(foraDoBullet(bullets, pontos).map((p) => p.texto)).toEqual(['30 usuários']);
    expect(foraDoBullet([], pontos).map((p) => p.texto)).toEqual(['12 relatórios', '~4 h por semana', '30 usuários']);
  });
});
