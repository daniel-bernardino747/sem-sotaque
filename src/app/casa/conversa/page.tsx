// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { VIEWPORT_CLARO } from '@/app/_visual/viewport';
import type { Sessao } from '@/db';
import { conversaTerminou } from '@/interrogatorio/fim';

import { sessaoDaRota } from '../_sessao';
import { Conversa } from '../_telas/conversa';
import { Importar } from '../_telas/importar';
import { MolduraNova } from '../_telas/moldura-nova';
import { ConversaParada } from '../_telas/parada';

export const metadata = { robots: { index: false, follow: false } };

const importando = (sessao: Sessao) => sessao.estado === 'consentiu' || sessao.estado === 'importou';

export const viewport = VIEWPORT_CLARO;

/**
 * The general conversation (`/conversa`), by the session's own state: the
 * import before it, the interrogation, and after the résumé the retomada. Once
 * the conversation ended, it only says so, with the menu (V6).
 */
export default async function PaginaDaConversa() {
  const sessao = await sessaoDaRota();

  if (importando(sessao)) {
    return (
      <MolduraNova area="conversa">
        <Importar sessao={sessao} />
      </MolduraNova>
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
