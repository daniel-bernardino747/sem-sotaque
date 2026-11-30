// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { EstadoSessao } from '@/db/schema';

export type Passo = 'comecar' | 'continuar' | 'curriculo' | 'vaga';

export interface Situacao {
  estado: EstadoSessao;
  /** "Achei uma vaga" is open (P5). */
  vagasAbertas: boolean;
  /** The conversation has something to go back to. Only asked once the interview ended. */
  emAberto: boolean;
}

/**
 * What the person does now (V2), and what they can do instead. Before the
 * consent the home does not open (`antesDaCasa`): `novo` starts like
 * `consentiu`. The first résumé is owed before the conversation opens again.
 */
export function proximoPasso({ estado, vagasAbertas, emAberto }: Situacao): { passo: Passo; tambem: Passo | null } {
  switch (estado) {
    case 'novo':
    case 'consentiu':
      return { passo: 'comecar', tambem: null };
    case 'importou':
    case 'interrogando':
      return vagasAbertas ? { passo: 'vaga', tambem: 'continuar' } : { passo: 'continuar', tambem: null };
    case 'gerando':
      return { passo: 'curriculo', tambem: vagasAbertas ? 'vaga' : null };
    case 'pronto':
    case 'encerrado':
      return { passo: vagasAbertas ? 'vaga' : 'curriculo', tambem: emAberto ? 'continuar' : null };
  }
}
