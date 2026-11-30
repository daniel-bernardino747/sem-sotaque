// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Lingua } from '@/lingua';

import { TEXTOS_PUBLICOS } from './_publica/_textos/publica';

/**
 * The code this app runs, as the AGPL asks a network service to offer (section
 * 13). A modified copy that is hosted for others points this at its own source.
 */
export const CODIGO_FONTE = 'https://github.com/daniel-bernardino747/sem-sotaque';

/** The links every footer carries (steps 22 and 24). The old look, only in Portuguese, goes away in #36. */
export function LinksLegais({ lingua = 'pt', visual = 'antigo' }: { lingua?: Lingua; visual?: 'antigo' | 'novo' }) {
  const t = TEXTOS_PUBLICOS[lingua].links;
  if (visual === 'novo') {
    return (
      <div className="c-botoes">
        <a className="c-link c-neutro" href="/termos">
          {t.termos}
        </a>
        <a className="c-link c-neutro" href="/privacidade">
          {t.privacidade}
        </a>
        <a className="c-link c-neutro" href={CODIGO_FONTE}>
          {t.codigo}
        </a>
      </div>
    );
  }
  return (
    <p className="links-legais">
      <a href="/termos">{t.termos}</a> · <a href="/privacidade">{t.privacidade}</a> · <a href={CODIGO_FONTE}>{t.codigo}</a>
    </p>
  );
}
