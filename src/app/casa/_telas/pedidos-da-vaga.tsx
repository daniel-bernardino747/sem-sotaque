// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { LinhaDoMapaGravada, Requisito, VagaComRequisitos } from '@/db';
import { linhaNaPagina } from '@/geracao/checagens';
import { linguaAtual } from '@/lingua/servidor';
import type { Selection } from '@/render';

import { TEXTOS_DAS_VAGAS } from '../_textos/vagas';
import type { CurriculoEntregue } from './curriculo-da-vaga';
import { langDaVaga } from './lista-de-vagas';
import { ResumoDosPedidos } from './partes-da-vaga';

import './vagas.css';

/**
 * Each requirement with the résumé line that answers it, as the page prints
 * it (a bullet or the stack line), or null ("não coberto").
 */
function linhasDoMapa(mapa: LinhaDoMapaGravada[], requisitos: Requisito[], selection: Selection): { requisito: Requisito; linha: string | null }[] {
  const porRequisito = new Map(mapa.map((m) => [m.requisitoId, m]));
  return requisitos.map((requisito) => {
    const m = porRequisito.get(requisito.id);
    return { requisito, linha: m ? linhaNaPagina(m, selection) : null };
  });
}

/**
 * What a Vaga asks for and where it is in the résumé, with what is not covered
 * in sight, in words and not only in red (V10, V13). Without a résumé, or one
 * with no map, what the reading found.
 */
export async function PedidosDaVaga({
  vaga,
  curriculo,
  emAberto,
}: {
  vaga: VagaComRequisitos;
  curriculo: CurriculoEntregue | null;
  /** The questions of its conversation still open. */
  emAberto: number;
}) {
  const t = TEXTOS_DAS_VAGAS[await linguaAtual()].conferida;
  const mapa = curriculo?.mapa && linhasDoMapa(curriculo.mapa, vaga.requisitos, curriculo.selection.json as Selection);
  if (!mapa?.length) return <ResumoDosPedidos vaga={vaga} />;
  return (
    <>
      <ul className="clio-vaga-pedidos">
        {mapa.map(({ requisito, linha }) => (
          <li key={requisito.id}>
            <p lang={langDaVaga(vaga)}>
              <strong>{requisito.texto}</strong>
            </p>
            {linha ? (
              <p className="c-suave" lang="en">
                {linha}
              </p>
            ) : (
              <p>
                <span className="c-etiqueta c-falta">{t.naoCoberto}</span>
              </p>
            )}
          </li>
        ))}
      </ul>
      {mapa.some((m) => !m.linha) && (
        <p className="c-suave">
          {t.naoCobertoDica} {emAberto > 0 ? t.conteNaVaga : t.conteEGere}
        </p>
      )}
    </>
  );
}
