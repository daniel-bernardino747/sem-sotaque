// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Lingua } from '@/lingua';
import { caminhoDoErro } from '@/llm/caminho';

import { TEXTOS_DO_CAMINHO } from '../_textos/caminho';

/** Where the person fixes the way to the model, in `MODO=local` (step 28). */
export const LINK_DA_CONFIGURACAO = '/casa/configuracao';

/**
 * Under a failed generation: when it failed through a subscription (M6),
 * which one, and where to fix it. The app never falls back to the API. A
 * Vaga's page, still the old one (#30), is only in Portuguese.
 */
export function AvisoDoCaminho({ erro, lingua = 'pt' }: { erro: string | null; lingua?: Lingua }) {
  const caminho = erro ? caminhoDoErro(erro) : null;
  if (!caminho) return null;
  const t = TEXTOS_DO_CAMINHO[lingua];
  return (
    <p className="motivo">
      {t.falhou(t.nome[caminho])} {t.confira.antes}
      <a href={LINK_DA_CONFIGURACAO} className="c-link">
        {t.confira.link}
      </a>
      {t.confira.depois}
    </p>
  );
}
