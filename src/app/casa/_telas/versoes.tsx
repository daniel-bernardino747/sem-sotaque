// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { versoesEntregues } from '@/db';
import { linguaAtual } from '@/lingua/servidor';

import { TEXTOS_DO_CURRICULO } from '../_textos/curriculo';
import { dataCurta } from './data-curta';

import './curriculo.css';

type Versao = Awaited<ReturnType<typeof versoesEntregues>>[number];

/** Where the PDF of a Version is: the general résumé's, or a Vaga's. Its route checks whose it is. */
export const enderecoDoPdf = (versao: number, vagaId: string | null = null) =>
  `${vagaId ? `/casa/vagas/${vagaId}` : '/casa'}/pdf?v=${versao}`;

/** Older Versions, each with its date and its PDF to open. */
export async function ListaDeVersoes({ versoes, vagaId }: { versoes: Versao[]; vagaId?: string }) {
  const lingua = await linguaAtual();
  return (
    <ul className="clio-curriculo-versoes">
      {versoes.map((v) => (
        <li key={v.versao}>
          <a className="c-link" href={enderecoDoPdf(v.versao, vagaId)} target="_blank" rel="noopener">
            {TEXTOS_DO_CURRICULO[lingua].versao(v.versao, dataCurta(v.terminadaEm, lingua))}
          </a>
        </li>
      ))}
    </ul>
  );
}
