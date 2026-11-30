// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { ReactNode } from 'react';

import { FONTES } from '@/app/_visual/fontes';
import { HTML_LANG, type Lingua } from '@/lingua';

import '@/app/_visual/tokens.css';
import '@/app/_visual/componentes.css';
import '@/app/_visual/moldura.css';

/**
 * The new look around a screen that knows nobody: the documents, the errors
 * and "dados apagados". Only the wordmark at the top: no account, no menu and
 * never Clio's face (V14). It reads nothing, so the error screen, in the
 * browser, uses it too: `lingua` comes from whoever draws it.
 */
export function MolduraPublica({ lingua, rodape, children }: { lingua: Lingua; rodape?: ReactNode; children: ReactNode }) {
  return (
    <div className={`clio-base clio-app ${FONTES}`} lang={HTML_LANG[lingua]}>
      <header className="clio-topo">
        <div className="clio-topo-dentro">
          <span className="clio-marca">Clio</span>
        </div>
      </header>
      <div className="clio-corpo">
        <main className="clio-tela">{children}</main>
        {rodape && <footer className="clio-pe">{rodape}</footer>}
      </div>
    </div>
  );
}
