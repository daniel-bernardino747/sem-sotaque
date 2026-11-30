// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { redirect } from 'next/navigation';

import { comecarEmIngles } from '@/lingua/servidor';
import { modo } from '@/modo';

/**
 * "Sign in" and "Subscribe" on the landing in English: the app starts in
 * English too (V22). Where it goes is fixed: nothing in the request chooses it.
 */
export async function GET(): Promise<never> {
  // MODO=local has no landing to come from.
  if (modo() === 'local') redirect('/casa');
  await comecarEmIngles();
  redirect('/entrar');
}
