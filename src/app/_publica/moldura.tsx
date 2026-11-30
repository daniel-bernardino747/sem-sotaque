// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { ReactNode } from 'react';

import { FONTES } from '@/app/_visual/fontes';
import { HTML_LANG, type Lingua } from '@/lingua';

import '@/app/_visual/tokens.css';
import '@/app/_visual/componentes.css';
import '@/app/_visual/moldura.css';
import './publica.css';

/**
 * The new look around a screen that knows nobody: the sign-in, the v0 link,
 * the documents, the errors and "dados apagados". Only the wordmark at the
 * top, with PT/EN at the sign-in (`topo`): no account, no menu and never
 * Clio's face (V14). It reads nothing, so the error screen, in the
 * browser, uses it too: `lingua` comes from whoever draws it.
 */
export function MolduraPublica({
  lingua,
  topo,
  rodape,
  estreita = false,
  children,
}: {
  lingua: Lingua;
  topo?: ReactNode;
  rodape?: ReactNode;
  /** A column as wide as one card, with the foot, if any, right after it: the sign-in and the v0 link. */
  estreita?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={`clio-base clio-app ${FONTES}`} lang={HTML_LANG[lingua]}>
      <header className="clio-topo">
        <div className="clio-topo-dentro">
          <span className="clio-marca">Clio</span>
          {topo}
        </div>
      </header>
      <div className={estreita ? 'clio-corpo clio-estreita' : 'clio-corpo'}>
        <main className="clio-tela">{children}</main>
        {rodape && <footer className="clio-pe">{rodape}</footer>}
      </div>
    </div>
  );
}
