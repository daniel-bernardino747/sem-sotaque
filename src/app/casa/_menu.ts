// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Entrada } from '@/conta/servidor';
import { antesDaCasa } from '@/sessao/tela';

/** The areas of the app. The Conta is at the top, not in the menu (V3). */
export type Area = 'inicio' | 'conversa' | 'vagas' | 'curriculo' | 'conta';

/** The menu's areas, in order (V2). */
export const ITENS_DO_MENU = ['inicio', 'conversa', 'vagas', 'curriculo'] as const satisfies readonly Area[];

/** Where each area opens: plain links, so opening one calls no action and writes nothing (V6). */
export const CAMINHO: Record<Area, string> = {
  inicio: '/casa',
  conversa: '/casa/conversa',
  vagas: '/casa/vagas',
  curriculo: '/casa/curriculo',
  conta: '/casa/conta',
};

type Quem = Pick<Entrada, 'acesso'> & { sessao: Parameters<typeof antesDaCasa>[0] | null };

/** The menu shows only once its areas open: past the subscription and the consent (V7). */
export function mostraMenu(entrada: Quem | null): boolean {
  return Boolean(entrada?.acesso && entrada.sessao && !antesDaCasa(entrada.sessao));
}
