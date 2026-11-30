// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import type { Lingua } from '@/lingua';
import { ProvedorDaLingua } from '@/lingua/cliente';
import type { ErroDoFim } from '@/sessao/fechamento';

import type { EstadoFim } from '../acoes';

/** What the action answered to what was sent: the form shows it as if it had just come back. */
let resposta: EstadoFim;
vi.mock('react', async (original) => {
  const react = await original<typeof import('react')>();
  return { ...react, useActionState: () => [resposta, () => {}, false] };
});

const { FormularioIndicacao, FormularioOpiniao } = await import('./fim');

const enviar = async (e: EstadoFim) => e;
const html = (lingua: Lingua, children: ReactNode) => renderToStaticMarkup(createElement(ProvedorDaLingua, { lingua, children }));
const indicacao = (lingua: Lingua) => html(lingua, createElement(FormularioIndicacao, { enviar, jaIndicou: 0 }));
const opiniao = (lingua: Lingua) => html(lingua, createElement(FormularioOpiniao, { enviar, jaEnviou: false }));

describe('after an error, the forms at the end keep what was typed and say it in the language of the screen', () => {
  it('every referral row', () => {
    resposta = { erro: { tipo: 'sem_contato', nome: 'Duda' }, enviados: 0, valores: { nome: ['Beto', 'Duda'], contato: ['11 98888', ''] } };
    const pt = indicacao('pt');
    expect([...pt.matchAll(/<input[^>]*value="([^"]*)"/g)].map((m) => m[1])).toEqual(['Beto', '11 98888', 'Duda', '']);
    expect(pt).toMatch(/role="alert"[^>]*>Falta o WhatsApp ou o LinkedIn de Duda\.</);
    expect(indicacao('en')).toMatch(/role="alert"[^>]*>The WhatsApp or LinkedIn of Duda is missing\.</);
  });

  it('the testimonial, its box and the comment', () => {
    const valores = { depoimento: ['Gostei muito.'], depoimento_pode_usar: ['sim'], comentario: ['O PDF demorou.'] };
    resposta = { erro: { tipo: 'texto_longo' }, enviados: 0, valores };
    const pt = opiniao('pt');
    expect(pt).toMatch(/Gostei muito\.<\/textarea>[\s\S]*O PDF demorou\.<\/textarea>/);
    expect(/<input[^>]*name="depoimento_pode_usar"[^>]*>/.exec(pt)![0]).toContain('checked=""');
    expect(pt).toMatch(/role="alert"[^>]*>Esse texto ficou longo demais\./);
    expect(opiniao('en')).toMatch(/role="alert"[^>]*>This text is too long\./);

    // A box that was not ticked never comes back ticked.
    resposta = { erro: { tipo: 'texto_longo' }, enviados: 0, valores: { depoimento: ['Gostei.'] } };
    expect(opiniao('pt')).not.toContain('checked');
  });

  it.each<[ErroDoFim['tipo'], string]>([
    ['sem_nome', 'Falta o nome de quem você indicou.'],
    ['longos', 'Nome e contato curtos, por favor.'],
    ['sem_ninguem', 'Escreva o nome e o contato de pelo menos uma pessoa.'],
    ['muitos', 'No máximo 10 de uma vez.'],
    ['sem_texto', 'Escreva pelo menos uma das duas, ou deixe para lá: é tudo opcional.'],
  ])('%s, in the same Portuguese words as ever', (tipo, frase) => {
    resposta = { erro: { tipo } as ErroDoFim, enviados: 0, valores: {} };
    expect(indicacao('pt')).toContain(`>${frase}<`);
  });
});
