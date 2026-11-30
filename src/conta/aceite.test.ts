// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

/**
 * An acceptance records the version of the text the server showed (V24): each
 * test shows the real screen, sends its form with a forged version, and looks
 * for the recorded version's text in what was shown.
 */
import { randomUUID } from 'node:crypto';

import { eq } from 'drizzle-orm';
import { createElement, type FunctionComponent } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, beforeEach, describe, expect, inject, it, vi } from 'vitest';

import { assinarConta } from '@/assinatura/falso';
import { textoDoConsentimento } from '@/conteudo/consentimento';
import { entrar, eventosDaSessao, registrarConsentimento, sessaoDaConta } from '@/db';
import { db, fecharDb } from '@/db/client';
import * as t from '@/db/schema';

/** The browser's cookies, as `next/headers` would read them in a request. */
const navegador = new Map<string, string>();
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (nome: string) => (navegador.has(nome) ? { name: nome, value: navegador.get(nome) } : undefined),
  }),
}));

const { COOKIE_CONTA } = await import('./acesso');
const { aceitarConsentimento, aceitarTudo, reaceitarConsentimento } = await import('@/app/casa/acoes');
const { Consentimento } = await import('@/app/casa/_telas/consentimento');
const { ConsentimentoCompleto } = await import('@/app/casa/_telas/consentimento-completo');
const { Reconsentimento } = await import('@/app/casa/_telas/reconsentimento');

const semBanco = !inject('bancoDisponivel');
afterAll(fecharDb);
beforeEach(() => navegador.clear());

/** An invented person, signed in and subscribed; `versao` is the text already accepted, if any. */
async function pessoa(versao?: string, estado: 'consentiu' | 'interrogando' = 'consentiu') {
  const r = await entrar({ provedor: 'google', idNoProvedor: randomUUID(), email: null, nome: 'Inventada' });
  if (r.tipo !== 'entrou') throw new Error(r.tipo);
  await assinarConta(r.conta.id);
  navegador.set(COOKIE_CONTA, r.acesso);
  const { id } = (await sessaoDaConta(r.conta.id))!;
  if (versao) {
    await registrarConsentimento(id, versao);
    await db().update(t.sessoes).set({ estado }).where(eq(t.sessoes.id, id));
  }
  return { contaId: r.conta.id, sessaoId: id };
}

/** The words of a screen, as the browser shows them. */
const mostrado = (tela: FunctionComponent) =>
  renderToStaticMarkup(createElement(tela))
    .replace(/<[^>]+>/g, '')
    .replaceAll('&quot;', '"')
    .replaceAll('&#x27;', "'")
    .replaceAll('&amp;', '&');

/** What a tampered screen sends: the fields of the form, plus versions nobody showed. */
function forjado([campo, valor]: readonly [string, string]): FormData {
  const form = new FormData();
  for (const nome of ['versao', 'texto', 'texto_consentimento_versao', 'textoConsentimentoVersao', 'consentimento']) form.set(nome, 'v1-en');
  form.set('lingua', 'en');
  form.set(campo, valor);
  return form;
}

describe.skipIf(semBanco)('what an acceptance records', () => {
  const ACEITES = [
    { nome: 'the consent', tela: Consentimento, acao: aceitarConsentimento, campo: ['aceito', 'sim'], antes: undefined, grava: 'v4' },
    { nome: 'the whole consent after the round', tela: ConsentimentoCompleto, acao: aceitarTudo, campo: ['aceito', 'sim'], antes: 'rodada-v1', grava: 'v4' },
    { nome: 'the second acceptance of v1', tela: Reconsentimento, acao: reaceitarConsentimento, campo: ['resposta', 'sim'], antes: 'v1', grava: 'v2' },
  ] as const;

  for (const { nome, tela, acao, campo, antes, grava } of ACEITES) {
    it(`${nome}: the version of the text shown, whatever the screen sends`, async () => {
      const p = await pessoa(antes, antes === 'v1' ? 'interrogando' : 'consentiu');
      const visto = mostrado(tela);
      // Next ends an action that worked with a redirect.
      await expect(acao(forjado(campo))).rejects.toMatchObject({ digest: expect.stringContaining('NEXT_REDIRECT') });

      const { textoConsentimentoVersao: versao } = (await sessaoDaConta(p.contaId))!;
      expect(versao).toBe(grava);
      for (const paragrafo of textoDoConsentimento(versao!)) {
        for (const { texto } of paragrafo) expect(visto).toContain(texto.trim().replace(/:$/, '')); // A label loses its colon on the screen.
      }
      const aceites = (await eventosDaSessao(p.sessaoId)).filter((e) => e.tipo === 'consentiu');
      expect(aceites.map((e) => (e.dados as { versao: string }).versao)).toEqual(antes ? [antes, grava] : [grava]);
    });
  }
});
