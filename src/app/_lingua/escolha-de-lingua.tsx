// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { LINGUAS } from '@/lingua';
import { escolherLingua } from '@/lingua/acoes';
import { inglesDisponivel, linguaAtual } from '@/lingua/servidor';

import { TEXTOS_DA_LINGUA } from './_textos/lingua';

/**
 * PT | EN (V22), for the Conta and the sign-in page, inside `clio-base`. With
 * the lock off there is nothing to choose, so there is no button. It is a form,
 * so it works before the JavaScript loads.
 */
export async function EscolhaDeLingua() {
  const atual = await linguaAtual();
  if (!inglesDisponivel()) return null;
  return (
    <form action={escolherLingua} className="c-lingua" role="group" aria-label={TEXTOS_DA_LINGUA[atual].titulo}>
      {LINGUAS.map((l) => (
        <button key={l} type="submit" name="lingua" value={l} aria-pressed={l === atual}>
          {l.toUpperCase()}
        </button>
      ))}
    </form>
  );
}
