// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { notFound, redirect } from 'next/navigation';

import { DadosApagados } from '@/app/_publica/apagado';
import { MolduraPublica } from '@/app/_publica/moldura';
import { VIEWPORT_CLARO } from '@/app/_visual/viewport';
import { TEXTOS_DA_ENTRADA } from '@/app/entrar/_textos/entrar';
import { BotoesDeEntrar } from '@/app/entrar/botoes';
import { contaAtual } from '@/conta/servidor';
import { situacaoDoLink } from '@/db';
import { linguaAtual } from '@/lingua/servidor';
import { modo } from '@/modo';

// No title of its own: the tab says only "Clio".
export const metadata = { robots: { index: false, follow: false } };

export const viewport = VIEWPORT_CLARO;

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
  const conta = await contaAtual();
  const situacao = await situacaoDoLink(token, conta?.id ?? null);
  if (situacao === 'nao_existe') notFound();
  if (situacao === 'casa') redirect('/casa');
  if (situacao === 'entrar') redirect('/entrar');
  const lingua = await linguaAtual();
  if (situacao === 'apagado') return <DadosApagados lingua={lingua} />;

  // No PT/EN here: its form would post to this address, which has the token.
  const t = TEXTOS_DA_ENTRADA[lingua].vincular;
  return (
    <MolduraPublica lingua={lingua} estreita>
      <section className="c-cartao">
        <h1>{t.titulo}</h1>
        <p>{t.texto}</p>
        <BotoesDeEntrar caminho={(p) => `/s/${token}/entrar/${p}`} />
      </section>
    </MolduraPublica>
  );
}
