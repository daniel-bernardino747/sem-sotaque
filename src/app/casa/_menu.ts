// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Entrada } from '@/conta/servidor';
import { antesDaCasa } from '@/sessao/tela';

/** The areas of the app. The Conta is at the top, not in the menu (V3). */
export type Area = 'inicio' | 'conversa' | 'vagas' | 'curriculo' | 'conta';

/** The menu's areas, in order (V2). */
export const ITENS_DO_MENU = ['inicio', 'conversa', 'vagas', 'curriculo'] as const satisfies readonly Area[];

/** Where each area opens: plain links, so opening one calls no action and writes nothing (V6). */
export const CAMINHO: Record<(typeof ITENS_DO_MENU)[number], string> = {
  inicio: '/casa',
  conversa: '/casa/conversa',
  // TODO(#25): '/casa/vagas', once it exists. Until then, the list at the home,
  // which opens for everyone (`/casa/vagas/nova` is closed before the gate, P5).
  vagas: '/casa#candidaturas-titulo',
  curriculo: '/casa/curriculo',
};

type Quem = Pick<Entrada, 'acesso'> & { sessao: Parameters<typeof antesDaCasa>[0] | null };

/** The menu shows only once its areas open: past the subscription and the consent (V7). */
export function mostraMenu(entrada: Quem | null): boolean {
  return Boolean(entrada?.acesso && entrada.sessao && !antesDaCasa(entrada.sessao));
}
