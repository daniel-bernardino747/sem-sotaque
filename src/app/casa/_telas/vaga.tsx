// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { curriculoEntregue, type Geracao, type VagaComRequisitos } from '@/db';
import { linguaAtual } from '@/lingua/servidor';

import { apagarVaga } from '../acoes';
import { TEXTOS_DAS_VAGAS } from '../_textos/vagas';
import { AbasDaVaga } from './abas-da-vaga';
import { ApagarVaga } from './apagar-vaga';
import { ConviteDaConversa } from './convite-da-conversa';
import { CurriculoDaVaga } from './curriculo-da-vaga';
import { Escrevendo } from './escrevendo';
import { AvisoDeVagaEmPortugues, ConferirVaga, NomeDaVaga } from './partes-da-vaga';
import { PedidosDaVaga } from './pedidos-da-vaga';
import { TodasAsVagas } from './vaga-nova';
import { VersoesProntas } from './versoes';

import './vagas.css';

/**
 * A confirmed Vaga (`/casa/vagas/<id>`; before, it is `VagaEntrando`), in two
 * tabs (V10): its résumé (step 17); and what it asks for, with its
 * conversation (step 16) and what can still be changed. After saving in the
 * second one, what opens has the next step: until there is a résumé, the first
 * one; then the second one, for what was marked.
 */
export async function Vaga({
  sessaoId,
  vaga,
  geracao,
  salvo,
  emAberto,
}: {
  sessaoId: string;
  vaga: VagaComRequisitos;
  /** Its newest generation, which is not running: that one is the waiting screen. */
  geracao: Geracao | null;
  salvo: boolean;
  /** The questions of its conversation still open. */
  emAberto: number;
}) {
  const t = TEXTOS_DAS_VAGAS[await linguaAtual()].conferida;
  // After a failure, only the PDFs ready before it are shown (`VersoesProntas`), not their map.
  const curriculo = geracao?.erro ? null : await curriculoEntregue(sessaoId, undefined, vaga.id);
  return (
    <div className="clio-vaga-tela">
      <TodasAsVagas />
      <NomeDaVaga vaga={vaga} />
      <AvisoDeVagaEmPortugues vaga={vaga} />
      {salvo && <p role="status">{t.salvo}</p>}
      <AbasDaVaga
        rotulo={t.abas}
        inicial={salvo && curriculo ? 'pede' : 'curriculo'}
        abas={[
          {
            id: 'curriculo',
            titulo: t.curriculo,
            painel: <CurriculoDaVaga sessaoId={sessaoId} vaga={vaga} geracao={geracao} curriculo={curriculo} emAberto={emAberto} />,
          },
          {
            id: 'pede',
            titulo: t.pede,
            painel: (
              <>
                <PedidosDaVaga vaga={vaga} curriculo={curriculo} emAberto={emAberto} />
                <ConviteDaConversa sessaoId={sessaoId} vagaId={vaga.id} emAberto={emAberto} principal={!curriculo} />
                <ConferirVaga sessaoId={sessaoId} vaga={vaga} />
              </>
            ),
          },
        ]}
      />
      <div>
        <ApagarVaga apagar={apagarVaga.bind(null, sessaoId, vaga.id)} />
      </div>
    </div>
  );
}

/** A confirmed Vaga while `geracao` is written: the waiting screen, then the PDFs ready before it. Nothing starts another. */
export async function VagaEscrevendo({ vaga, geracao }: { vaga: VagaComRequisitos; geracao: Geracao }) {
  return (
    <div className="clio-vaga-tela">
      <TodasAsVagas />
      <NomeDaVaga vaga={vaga} />
      <Escrevendo etapa={geracao.etapa} titulo={TEXTOS_DAS_VAGAS[await linguaAtual()].curriculo.titulo} />
      <VersoesProntas geracao={geracao} />
    </div>
  );
}
