// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { redirect } from 'next/navigation';

import { VIEWPORT_CLARO } from '@/app/_visual/viewport';
import { conversaTerminou } from '@/interrogatorio/fim';

import { vagaDaRota } from '../../../_sessao';
import { Conversa } from '../../../_telas/conversa';
import { MolduraNova } from '../../../_telas/moldura-nova';

export const metadata = { robots: { index: false, follow: false } };
export const viewport = VIEWPORT_CLARO;

/**
 * A Vaga's conversation (`/vagas/<id>/conversa`, step 16): the same chat as
 * the general one, on the Vaga's own messages. Another account's Vaga is a
 * 404; a Vaga not yet confirmed, or whose conversation is not open, goes back
 * to its page. Only the button there opens it (V6).
 */
export default async function ConversaDaVaga({ params }: { params: Promise<{ id: string }> }) {
  const { sessao, vaga } = await vagaDaRota((await params).id);
  if (vaga.estagio !== 'confirmada' || (await conversaTerminou(sessao, vaga.id))) {
    redirect(`/casa/vagas/${vaga.id}`);
  }

  return (
    <MolduraNova area="vagas" voltar={`/casa/vagas/${vaga.id}`}>
      <Conversa sessao={sessao} vagaId={vaga.id} />
    </MolduraNova>
  );
}
