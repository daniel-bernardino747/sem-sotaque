// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Lingua } from '@/app/_landing/lingua';

import type { Area } from '../_menu';

interface TextosDaMoldura {
  menu: string;
  areas: Record<Area, string>;
  voltar: string;
  sair: string;
}

/** The new frame's words, from the approved prototype. Only `pt` shows until #21. */
export const TEXTOS_DA_MOLDURA: Record<Lingua, TextosDaMoldura> = {
  pt: {
    menu: 'Menu principal',
    areas: { inicio: 'Início', conversa: 'Conversa', vagas: 'Vagas', curriculo: 'Currículo', conta: 'Conta' },
    voltar: 'Voltar',
    sair: 'Sair',
  },
  en: {
    menu: 'Main menu',
    areas: { inicio: 'Home', conversa: 'Interview', vagas: 'Jobs', curriculo: 'Résumé', conta: 'Account' },
    voltar: 'Back',
    sair: 'Sign out',
  },
};
