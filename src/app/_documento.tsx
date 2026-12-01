// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Lingua } from '@/lingua';

import { TEXTOS_PUBLICOS } from './_publica/_textos/publica';

/**
 * The code this app runs, as the AGPL asks a network service to offer (section
 * 13). A modified copy that is hosted for others points this at its own source.
 */
export const CODIGO_FONTE = 'https://github.com/daniel-bernardino747/sem-sotaque';

/** The links to the terms, the policy and the code, in the footer of the sign-in and of the legal texts (steps 22 and 24). */
export function LinksLegais({ lingua }: { lingua: Lingua }) {
  const t = TEXTOS_PUBLICOS[lingua].links;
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
