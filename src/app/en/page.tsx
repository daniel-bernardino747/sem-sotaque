// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Metadata, Viewport } from 'next';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';

import { modo } from '@/modo';

import { Landing } from '../_landing/landing';

const DESCRICAO =
  'Clio is a career agent for Brazilian developers applying to jobs abroad, in English. By Daniel Bernardino.';

export const metadata: Metadata = {
  title: 'sem-sotaque',
  description: DESCRICAO,
  openGraph: { title: 'sem-sotaque', description: DESCRICAO, locale: 'en_US', type: 'website' },
  alternates: { languages: { 'pt-BR': '/', en: '/en' } },
};

export const viewport: Viewport = { themeColor: '#ffffff', colorScheme: 'light' };

/**
 * The landing in English (step 29). The app behind it speaks Portuguese: the
 * page says so ("Clio asks you in Portuguese"). The root layout keeps
 * `<html lang="pt-BR">`; the page's wrapper says `lang="en"`.
 */
export default async function HomeEn() {
  // As `/`: in MODO=local there is nothing to sell.
  await connection();
  if (modo() === 'local') redirect('/casa');
  return <Landing lingua="en" />;
}
