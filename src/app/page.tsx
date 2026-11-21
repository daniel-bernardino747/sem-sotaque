// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Metadata, Viewport } from 'next';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';

import { modo } from '@/modo';

import { Landing } from './_landing/landing';

const DESCRICAO =
  'Clio é um agente de carreira para dev brasileiro que se candidata a vaga internacional, em inglês. Por Daniel Bernardino.';

export const metadata: Metadata = {
  title: 'sem-sotaque',
  description: DESCRICAO,
  openGraph: { title: 'sem-sotaque', description: DESCRICAO, locale: 'pt_BR', type: 'website' },
  alternates: { languages: { 'pt-BR': '/', en: '/en' } },
};

/** The landing is light, unlike the cobalt app: the browser bar and the form controls follow it. */
export const viewport: Viewport = { themeColor: '#ffffff', colorScheme: 'light' };

/**
 * The sales page (step 29, replacing the one of step 25): the landing of the
 * approved prototype, in Portuguese. The English one is `/en`.
 */
export default async function Home() {
  // MODO=local: one person, on their own machine, has nothing to be sold. Read
  // per request: prerendered at build, the page would read the build's MODO,
  // and the same image runs both modes.
  await connection();
  if (modo() === 'local') redirect('/casa');
  return <Landing lingua="pt" />;
}
