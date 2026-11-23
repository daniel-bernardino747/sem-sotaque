// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';

import { lerLinha } from './teste-de-linha';

const tipos = (linha: string) => lerLinha(linha).perguntas.map((p) => p.tipo);
const marcados = (linha: string) => lerLinha(linha).trechos.map((t) => linha.slice(t.inicio, t.fim));

describe('o teste de uma linha do currículo (the landing search box)', () => {
  it('asks about the verb that tells the task, and about the missing number', () => {
    const linha = 'Implementei melhorias na API de pagamentos';
    expect(marcados(linha)).toEqual(['Implementei']);
    expect(tipos(linha)).toEqual(['verbo', 'semNumero']);
  });

  it('reads English lines too', () => {
    expect(tipos('Worked on the checkout and helped the team')).toEqual(['verbo', 'verbo', 'semNumero']);
    expect(marcados('Responsible for several microservices')).toEqual(['Responsible for', 'several']);
  });

  it('asks for the base of a percentage, unless the line already has it', () => {
    expect(tipos('Reduzi o tempo de resposta em 40%')).toEqual(['porcento']);
    expect(tipos('Reduzi o tempo de resposta em 40%, de 500 ms para 300 ms')).toEqual([]);
    expect(tipos('Cut p95 latency by 40% (from 500ms to 300ms)')).toEqual([]);
  });

  it('marks the adjective that stands where a number should', () => {
    expect(marcados('Melhorei significativamente a performance')).toEqual(['Melhorei', 'significativamente']);
  });

  it('does not take a year or a version for a measure', () => {
    expect(tipos('Migrei o backend para Java 17 em 2023')).toEqual(['semNumero']);
    expect(tipos('Cortei ~30 chamados por semana')).toEqual([]);
    expect(tipos('Atendi 30 clientes por dia')).toEqual([]);
  });

  it('does not mark a verb inside another word, and asks once per repeated stretch', () => {
    expect(marcados('Os desenvolvimentos do time')).toEqual([]);
    expect(tipos('Ajudei a squad A e ajudei a squad B com 3 deploys')).toEqual(['verbo']);
  });

  it('asks nothing of a line that already tells what changed, with a number', () => {
    expect(lerLinha('Cortei os chamados de suporte de ~30 para ~5 por semana').perguntas).toEqual([]);
  });
});
