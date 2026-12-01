// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

'use server';

import { lerLingua } from '.';
import { guardarLingua } from './servidor';

/**
 * The PT/EN button. It asks for no sign-in, as it goes on the sign-in page too
 * (#26): it only sets this browser's own cookie. The answer brings the same page in
 * the new language, so it goes nowhere.
 */
export async function escolherLingua(form: FormData): Promise<void> {
  const lingua = lerLingua(form.get('lingua'));
  if (lingua) await guardarLingua(lingua);
}
