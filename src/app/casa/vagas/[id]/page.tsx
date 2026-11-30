// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { VIEWPORT_CLARO } from '@/app/_visual/viewport';
import { perguntasEmAberto } from '@/avaliador';
import { emAndamento, ultimaGeracao } from '@/db';
import { garantirGeracao } from '@/geracao/segundo-plano';
import { garantirLeitura } from '@/vaga';

import { vagaDaRota } from '../../_sessao';
import { Espera } from '../../_telas/espera';
import { Moldura } from '../../_telas/moldura';
import { MolduraNova } from '../../_telas/moldura-nova';
import { Vaga } from '../../_telas/vaga';
import { VagaEntrando } from '../../_telas/vaga-entrando';

export const metadata = { robots: { index: false, follow: false } };
export const viewport = VIEWPORT_CLARO;

/**
 * A Vaga (`/casa/vagas/<id>`; another account's is a 404, `vagaDaRota`). A reading or a
 * generation that died with the process starts again here; while the Vaga's
 * résumé is being written, the page is the waiting screen.
 */
export default async function PaginaDaVaga({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ salvo?: string }>;
}) {
  const { sessao, vaga } = await vagaDaRota((await params).id);
  if (vaga.estagio === 'lendo') await garantirLeitura(sessao.id, vaga.id);
  if (vaga.estagio !== 'confirmada') {
    return (
      <MolduraNova area="vagas">
        <VagaEntrando vaga={vaga} />
      </MolduraNova>
    );
  }

  const geracao = await ultimaGeracao(sessao.id, vaga.id);
  if (geracao && emAndamento(geracao)) {
    await garantirGeracao(sessao.id, { vagaId: vaga.id });
    return (
      <Moldura>
        <Espera etapa={geracao.etapa} />
      </Moldura>
    );
  }
  const emAberto = await perguntasEmAberto(sessao.id, vaga.id);

  return (
    <MolduraNova area="vagas">
      <Vaga sessaoId={sessao.id} vaga={vaga} geracao={geracao} salvo={(await searchParams).salvo === '1'} emAberto={emAberto} />
    </MolduraNova>
  );
}
