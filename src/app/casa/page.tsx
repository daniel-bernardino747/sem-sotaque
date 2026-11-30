// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Viewport } from 'next';
import { redirect } from 'next/navigation';

import { VIEWPORT_CLARO } from '@/app/_visual/viewport';
import { telaSemAcesso } from '@/assinatura/acesso';
import { entradaAtual } from '@/conta/servidor';
import { assinaturaDaConta, situacao, temCorpus } from '@/db';
import { antesDaCasa } from '@/sessao/tela';

import { mostraMenu } from './_menu';
import { Consentimento } from './_telas/consentimento';
import { ConsentimentoCompleto } from './_telas/consentimento-completo';
import { Inicio } from './_telas/inicio';
import { Moldura } from './_telas/moldura';
import { MolduraNova } from './_telas/moldura-nova';
import { Reconsentimento } from './_telas/reconsentimento';
import { SemAcesso } from './_telas/sem-acesso';

export const metadata = { robots: { index: false, follow: false } };

/** The paywall (#26) and the consents (#27) are still on the old frame, in cobalt: Início opens when the menu does. */
export async function generateViewport(): Promise<Viewport> {
  return mostraMenu(await entradaAtual()) ? VIEWPORT_CLARO : {};
}

/**
 * The signed-in person's home (`/casa`). Signed out goes to `/entrar`.
 * Without a subscription it shows only the paywall (step 21); then the
 * consent (or the new consent text); then Início. Each other area has its
 * own route. Back from the Checkout, Stripe adds
 * `?assinatura=ok`.
 */
export default async function PaginaDaCasa({ searchParams }: { searchParams: Promise<{ assinatura?: string }> }) {
  const entrada = await entradaAtual();
  const sessao = entrada?.sessao;
  if (!entrada || !sessao) redirect('/entrar');

  if (!entrada.acesso) {
    const tela = telaSemAcesso(situacao(await assinaturaDaConta(entrada.conta.id)), (await searchParams).assinatura === 'ok');
    return (
      <Moldura>
        <SemAcesso sessaoId={sessao.id} tela={tela} temCorpus={await temCorpus(sessao.id)} />
      </Moldura>
    );
  }

  const antes = antesDaCasa(sessao);
  if (!antes) {
    return (
      <MolduraNova area="inicio">
        <Inicio sessao={sessao} />
      </MolduraNova>
    );
  }
  return (
    <Moldura>
      {antes === 'consentimento' ? (
        <Consentimento sessaoId={sessao.id} />
      ) : antes === 'consentimento_completo' ? (
        <ConsentimentoCompleto />
      ) : (
        <Reconsentimento />
      )}
    </Moldura>
  );
}
