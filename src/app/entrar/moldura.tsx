// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { ReactNode } from 'react';

import { FONTES } from '@/app/_visual/fontes';
import { HTML_LANG } from '@/lingua';
import { linguaAtual } from '@/lingua/servidor';

import '@/app/_visual/tokens.css';
import '@/app/_visual/componentes.css';
import '@/app/_visual/moldura.css';
import './entrar.css';

/**
 * The frame of the sign-in and of a v0 link (step 37): the look of
 * `MolduraNova`, with nothing of the signed-in app. No menu, no Conta and no
 * client component that reports the address, which on a v0 link has its token.
 *
 * A page on it also exports `viewport = VIEWPORT_CLARO`.
 */
export async function MolduraDaEntrada({ topo, rodape, children }: { topo?: ReactNode; rodape?: ReactNode; children: ReactNode }) {
  return (
    <div className={`clio-base clio-app ${FONTES}`} lang={HTML_LANG[await linguaAtual()]}>
      <header className="clio-topo">
        <div className="clio-topo-dentro">
          <span className="clio-marca">Clio</span>
          {topo}
        </div>
      </header>
      <div className="clio-corpo clio-entrada">
        <main className="clio-tela">{children}</main>
        {rodape && <footer className="clio-pe">{rodape}</footer>}
      </div>
    </div>
  );
}
