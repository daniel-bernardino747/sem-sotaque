// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import type { Lingua } from '@/lingua';
import { ProvedorDaLingua } from '@/lingua/cliente';

import type { EstadoCabecalho } from '../acoes';

/** What the action answered to what was sent: the form shows it as if it had just come back. */
let resposta: EstadoCabecalho | null = null;
vi.mock('react', async (original) => {
  const react = await original<typeof import('react')>();
  return { ...react, useActionState: (_acao: unknown, inicial: EstadoCabecalho) => [resposta ?? inicial, () => {}, false] };
});

const { FormularioCabecalho } = await import('./cabecalho');

const html = (lingua: Lingua, props: Partial<Parameters<typeof FormularioCabecalho>[0]> = {}) =>
  renderToStaticMarkup(
    createElement(ProvedorDaLingua, {
      lingua,
      children: createElement(FormularioCabecalho, { enviar: async (e) => e, ...props }) as ReactNode,
    }),
  );

describe('the header form', () => {
  it('shows what is already saved, to be changed', () => {
    resposta = null;
    expect(html('pt', { inicial: { nome: 'Ada Teste', local: 'Recife, Brazil' } })).toMatch(/value="Ada Teste"[\s\S]*value="Recife, Brazil"/);
  });

  it('keeps what was typed after an error, says it in the language of the screen and marks the field', () => {
    resposta = { erro: 'disponibilidade', valores: { nome: 'Ada Nova', email: 'ada@example.com', linkedin: 'linkedin.com/in/ada', github: '', local: 'Recife, remoto' } };
    const pt = html('pt', { visual: 'novo', inicial: { nome: 'Ada Teste' } });
    for (const valor of ['Ada Nova', 'ada@example.com', 'linkedin.com/in/ada', 'Recife, remoto']) expect(pt).toContain(`value="${valor}"`);
    expect(pt).not.toContain('Ada Teste');
    expect(pt).toMatch(/role="alert"[^>]*>Só a cidade e o país/);
    expect(pt.match(/<input[^>]*aria-invalid="true"[^>]*>/g)).toEqual([expect.stringContaining('name="local"')]);
    expect(html('en', { visual: 'novo' })).toMatch(/role="alert"[^>]*>Only the city and the country/);
  });

  it('has the new look only where it is asked for: the Vaga is still on the old screen (#30)', () => {
    resposta = null;
    expect(html('pt')).not.toContain('c-campo');
    expect(html('pt')).toContain('class="campo"');
    expect(html('pt', { visual: 'novo' })).not.toContain('class="campo"');
  });
});
