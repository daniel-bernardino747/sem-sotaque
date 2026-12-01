// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

'use client';

import type { MouseEvent } from 'react';

import type { Lingua } from '@/lingua';

import { ROTA } from './lingua';

/**
 * PT | EN (the prototype's last script): switching keeps the reader at the
 * same section, since both pages share the section ids. Without JavaScript the
 * link still goes to the other page, at the top.
 */
export function TrocaDeLingua({ lingua, aria }: { lingua: Lingua; aria: string }) {
  function irPara(e: MouseEvent<HTMLAnchorElement>, destino: Lingua) {
    if (destino === lingua) {
      e.preventDefault();
      return;
    }
    let aqui: Element | null = null;
    for (const s of document.querySelectorAll('.landing main section[id]')) {
      if (s.getBoundingClientRect().top <= window.innerHeight * 0.35) aqui = s;
    }
    if (aqui) {
      e.preventDefault();
      window.location.href = `${ROTA[destino]}#${aqui.id}`;
    }
  }

  return (
    <nav className="lang-switch" id="lang-switch" aria-label={aria}>
      {(['pt', 'en'] as const).map((l) => (
        <a
          key={l}
          href={ROTA[l]}
          lang={l === 'pt' ? 'pt-BR' : 'en'}
          aria-current={l === lingua ? 'true' : undefined}
          data-lang={l}
          onClick={(e) => irPara(e, l)}
        >
          {l.toUpperCase()}
        </a>
      ))}
    </nav>
  );
}
