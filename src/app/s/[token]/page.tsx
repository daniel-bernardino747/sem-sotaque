// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Viewport } from 'next';
import { notFound, redirect } from 'next/navigation';
import { cache } from 'react';

import { VIEWPORT_CLARO } from '@/app/_visual/viewport';
import { Apagado } from '@/app/casa/_telas/apagado';
import { TEXTOS_DA_ENTRADA } from '@/app/entrar/_textos/entrar';
import { BotoesDeEntrar } from '@/app/entrar/botoes';
import { MolduraDaEntrada } from '@/app/entrar/moldura';
import { Faixa } from '@/app/marca';
import { contaAtual } from '@/conta/servidor';
import { situacaoDoLink } from '@/db';
import { linguaAtual } from '@/lingua/servidor';
import { modo } from '@/modo';

// No title of its own: nothing about the link reaches the tab or the history.
export const metadata = { robots: { index: false, follow: false } };

/** What the link is to whoever opened it: one read for the viewport and the page. */
const situacaoAqui = cache(async (token: string) => situacaoDoLink(token, (await contaAtual())?.id ?? null));

/** The erased link is still on the old look, in cobalt (#33): then this is only `VIEWPORT_CLARO`. */
export async function generateViewport({ params }: { params: Promise<{ token: string }> }): Promise<Viewport> {
  if (modo() === 'local') return {};
  return (await situacaoAqui((await params).token)) === 'vincular' ? VIEWPORT_CLARO : {};
}

/**
 * A v0 link (step 20). It is no longer the key: the first time, it asks for a
 * sign-in and the callback links its Tester to the account; after that it
 * only leads to the sign-in (or home, signed in as its account). Another
 * account's link and an unknown one are the same 404; an erased one still
 * says so.
 */
export default async function LinkAntigo({ params }: { params: Promise<{ token: string }> }) {
  // MODO=local has no links to link: whatever the token, the one home.
  if (modo() === 'local') redirect('/casa');
  const { token } = await params;
  const situacao = await situacaoAqui(token);
  if (situacao === 'nao_existe') notFound();
  if (situacao === 'casa') redirect('/casa');
  if (situacao === 'entrar') redirect('/entrar');
  if (situacao === 'apagado')
    return (
      <>
        <Faixa />
        <Apagado />
      </>
    );

  // No PT/EN here: its form would post to this address, which has the token.
  const t = TEXTOS_DA_ENTRADA[await linguaAtual()];
  return (
    <MolduraDaEntrada>
      <section className="c-cartao">
        <h1>{t.vincular.titulo}</h1>
        <p>{t.vincular.texto}</p>
        <BotoesDeEntrar caminho={(p) => `/s/${token}/entrar/${p}`} />
      </section>
    </MolduraDaEntrada>
  );
}
