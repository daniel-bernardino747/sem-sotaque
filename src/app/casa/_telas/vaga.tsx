// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { VagaComRequisitos } from '@/db';
import { linguaAtual } from '@/lingua/servidor';

import { apagarVaga } from '../acoes';
import { TEXTOS_DAS_VAGAS } from '../_textos/vagas';
import { AbasDaVaga } from './abas-da-vaga';
import { ApagarVaga } from './apagar-vaga';
import { ConversaDaVaga } from './conversa-da-vaga';
import { CurriculoDaVaga } from './curriculo-da-vaga';
import { AvisoDeVagaEmPortugues, ConferirVaga, NomeDaVaga, ResumoDosPedidos } from './partes-da-vaga';
import { TodasAsVagas } from './vaga-nova';

import './vagas.css';

/**
 * A confirmed Vaga (`/casa/vagas/<id>`; before, it is `VagaEntrando`), in two
 * tabs (V10): its résumé (step 17); and what it asks for, with its
 * conversation (step 16) and what can still be changed. What was just saved is
 * said in the second one, so that is the one that opens.
 */
export async function Vaga({
  sessaoId,
  vaga,
  salvo,
  emAberto,
}: {
  sessaoId: string;
  vaga: VagaComRequisitos;
  salvo: boolean;
  /** The questions of its conversation still open. */
  emAberto: number;
}) {
  const t = TEXTOS_DAS_VAGAS[await linguaAtual()].conferida;
  return (
    <>
      <TodasAsVagas />
      <NomeDaVaga vaga={vaga} />
      <AvisoDeVagaEmPortugues vaga={vaga} />
      <AbasDaVaga
        rotulo={t.abas}
        inicial={salvo ? 'pede' : 'curriculo'}
        abas={[
          { id: 'curriculo', titulo: t.curriculo, painel: <CurriculoDaVaga sessaoId={sessaoId} vaga={vaga} emAberto={emAberto} /> },
          {
            id: 'pede',
            titulo: t.pede,
            painel: (
              <>
                <ResumoDosPedidos vaga={vaga} />
                <ConversaDaVaga vagaId={vaga.id} emAberto={emAberto} />
                {salvo && <p role="status">{t.salvo}</p>}
                <ConferirVaga vaga={vaga} />
              </>
            ),
          },
        ]}
      />
      <div>
        <ApagarVaga apagar={apagarVaga.bind(null, vaga.id)} visual="novo" />
      </div>
    </>
  );
}
