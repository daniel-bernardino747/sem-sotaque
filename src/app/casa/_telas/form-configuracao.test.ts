// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { Lingua } from '@/lingua';
import { ProvedorDaLingua } from '@/lingua/cliente';

import type { EstadoConfiguracao } from '../acoes';

/** What the action answered to what was sent: the form shows it as if it had just come back. */
let resposta: EstadoConfiguracao | null = null;
vi.mock('react', async (original) => {
  const react = await original<typeof import('react')>();
  return { ...react, useActionState: (_acao: unknown, inicial: EstadoConfiguracao) => [resposta ?? inicial, () => {}, false] };
});

const { FormConfiguracao } = await import('./form-configuracao');

const html = (lingua: Lingua) =>
  renderToStaticMarkup(
    createElement(ProvedorDaLingua, {
      lingua,
      children: createElement(FormConfiguracao, {
        salvar: async (e) => e,
        status: {
          api: { disponivel: true, detalhe: { codigo: 'chave' } },
          assinatura_claude: { disponivel: true, detalhe: { codigo: 'claude', extra: null } },
          assinatura_chatgpt: { disponivel: false, motivo: { codigo: 'codex_ausente' } },
        },
        atual: 'api',
        modeloCodex: 'modelo-guardado',
      }),
    }),
  );
const marcada = (pagina: string) => pagina.match(/<input[^>]*checked=""[^>]*>/g)?.map((i) => /value="([^"]+)"/.exec(i)![1]);

describe('the form of the configuration', () => {
  beforeEach(() => {
    resposta = null;
  });

  it('opens with what is saved', () => {
    expect(marcada(html('pt'))).toEqual(['api']);
    expect(html('pt')).toContain('value="modelo-guardado"');
  });

  it('after an error, keeps what was sent and says what is wrong in the language of the screen', () => {
    resposta = { erro: { codigo: 'claude_sem_login' }, salvo: false, valores: { caminho: 'assinatura_claude', modeloCodex: '' } };
    const pt = html('pt');
    expect(marcada(pt)).toEqual(['assinatura_claude']);
    expect(pt).not.toContain('modelo-guardado');
    expect(pt).toMatch(/role="alert"[^>]*>O claude está instalado, mas sem login/);
    expect(html('en')).toMatch(/role="alert"[^>]*>claude is installed but not signed in/);
  });

  it('after saving, keeps what was saved and says so', () => {
    resposta = { erro: null, salvo: true, valores: { caminho: 'assinatura_claude', modeloCodex: 'modelo-novo' } };
    const pagina = html('pt');
    expect(marcada(pagina)).toEqual(['assinatura_claude']);
    expect(pagina).toContain('value="modelo-novo"');
    expect(pagina).toMatch(/role="status"[^>]*>Guardado\./);
  });
});
