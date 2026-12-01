// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Sessao } from '@/db';
import { conversaTerminou } from '@/interrogatorio/fim';

import { sessaoDaRota } from '../_sessao';
import { Conversa } from '../_telas/conversa';
import { Importar } from '../_telas/importar';
import { Moldura } from '../_telas/moldura';
import { NaoEnviadosDaConversa } from '../_telas/nao-enviados-da-conversa';
import { ConversaParada } from '../_telas/parada';

export const metadata = { robots: { index: false, follow: false } };

const importando = (sessao: Sessao) => sessao.estado === 'consentiu' || sessao.estado === 'importou';

/**
 * The general conversation (`/conversa`), by the session's own state: the
 * import before it, the interrogation, and after the résumé the retomada. Once
 * the conversation ended, it only says so, with the menu (V6).
 */
export default async function PaginaDaConversa() {
  const sessao = await sessaoDaRota();

  if (importando(sessao)) {
    return (
      <Moldura area="conversa">
        <Importar sessao={sessao} />
      </Moldura>
    );
  }

  if (await conversaTerminou(sessao)) {
    return (
      <Moldura area="conversa">
        <NaoEnviadosDaConversa sessaoId={sessao.id} />
        <ConversaParada sessao={sessao} />
      </Moldura>
    );
  }

  return (
    <Moldura area="conversa" voltar="/casa">
      <Conversa sessao={sessao} />
    </Moldura>
  );
}
