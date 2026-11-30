// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Viewport } from 'next';
import { redirect } from 'next/navigation';

import { VIEWPORT_CLARO } from '@/app/_visual/viewport';
import { sessaoAtual } from '@/conta/servidor';
import type { Sessao } from '@/db';
import { conversaTerminou } from '@/interrogatorio/fim';

import { sessaoDaRota } from '../_sessao';
import { Conversa } from '../_telas/conversa';
import { Importar } from '../_telas/importar';
import { Moldura } from '../_telas/moldura';
import { MolduraNova } from '../_telas/moldura-nova';
import { ConversaParada } from '../_telas/parada';

export const metadata = { robots: { index: false, follow: false } };

const importando = (sessao: Sessao) => sessao.estado === 'consentiu' || sessao.estado === 'importou';

/** The import is still on the old frame, in cobalt: #27 makes this the constant of the other pages. */
export async function generateViewport(): Promise<Viewport> {
  const sessao = await sessaoAtual();
  return !sessao || importando(sessao) ? {} : VIEWPORT_CLARO;
}

/**
 * The general conversation (`/conversa`), by the session's own state: the
 * import before it, the interrogation, and after the résumé the retomada. With
 * the résumé owed (`gerando`) it is the résumé page. Once the conversation
 * ended, it only says so, with the menu (V6).
 */
export default async function PaginaDaConversa() {
  const sessao = await sessaoDaRota();
  if (sessao.estado === 'gerando') redirect('/casa/curriculo');

  if (importando(sessao)) {
    return (
      <Moldura>
        <Importar sessao={sessao} />
      </Moldura>
    );
  }

  if (await conversaTerminou(sessao)) {
    return (
      <MolduraNova area="conversa">
        <ConversaParada sessao={sessao} />
      </MolduraNova>
    );
  }

  return (
    <MolduraNova area="conversa" voltar="/casa">
      <Conversa sessao={sessao} />
    </MolduraNova>
  );
}
