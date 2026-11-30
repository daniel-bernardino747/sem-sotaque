// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { separarLingua, textoDaRodada } from '@/conteudo/consentimento';
import type { Sessao } from '@/db';

/**
 * What a link asks before the home: the consent, or the new consent text. The
 * session's `estado` records how far the person got (the funnel reads it); it
 * no longer decides the screen (step 14). Each route decides by its own state.
 */
export type AntesDaCasa = 'consentimento' | 'consentimento_completo' | 'reconsentimento';

type Portao = Pick<Sessao, 'estado' | 'textoConsentimentoVersao' | 'recusouAvaliadorEm'>;

/**
 * A session mid-interrogation that accepted consent v1 and has not answered
 * v2 yet: it sees the new text before the next question (step 10).
 */
export function precisaReaceitar(sessao: Portao): boolean {
  const versao = sessao.textoConsentimentoVersao;
  return sessao.estado === 'interrogando' && versao !== null && separarLingua(versao).texto === 'v1' && !sessao.recusouAvaliadorEm;
}

/**
 * What the person owes before the home, or null when the home opens. Asked
 * only past the paywall: who accepted just the free round's text and
 * subscribed owes the whole consent (step 30).
 */
export function antesDaCasa(sessao: Portao): AntesDaCasa | null {
  if (sessao.estado === 'novo') return 'consentimento';
  if (textoDaRodada(sessao.textoConsentimentoVersao)) return 'consentimento_completo';
  return precisaReaceitar(sessao) ? 'reconsentimento' : null;
}
