// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';

import { modo } from '@/modo';

import { Landing } from '../_landing/landing';
import { VIEWPORT_CLARO } from '../_visual/viewport';

const DESCRICAO =
  'Clio is a career agent for Brazilian developers applying to jobs abroad, in English. By Daniel Bernardino.';

export const metadata: Metadata = {
  title: 'Clio',
  description: DESCRICAO,
  openGraph: { title: 'Clio', description: DESCRICAO, locale: 'en_US', type: 'website' },
  alternates: { languages: { 'pt-BR': '/', en: '/en' } },
};

export const viewport = VIEWPORT_CLARO;

/**
 * The landing in English (step 29), whatever the app's language or the lock
 * on it. The interview is in Portuguese, and the page says so ("Clio asks you
 * in Portuguese"). `<html lang>` follows the app's language; the page's
 * wrapper says `lang="en"`.
 */
export default async function HomeEn() {
  // As `/`: in MODO=local there is nothing to sell.
  await connection();
  if (modo() === 'local') redirect('/casa');
  return <Landing lingua="en" />;
}
