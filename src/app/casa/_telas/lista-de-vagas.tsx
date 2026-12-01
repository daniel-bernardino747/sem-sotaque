// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Vaga } from '@/db';
import type { EstagioVaga } from '@/db/schema';
import { HTML_LANG } from '@/lingua';
import { linguaAtual } from '@/lingua/servidor';

import { TEXTOS_DAS_VAGAS } from '../_textos/vagas';

import './vagas.css';

/** Green only for what is done; a failure is red. Each one says it in words too (V13). */
const ETIQUETA: Record<EstagioVaga, string> = {
  lendo: 'c-etiqueta c-neutra',
  leitura_falhou: 'c-etiqueta c-falta',
  lida: 'c-etiqueta c-neutra',
  confirmada: 'c-etiqueta',
};

/**
 * The `lang` of what comes from the posting (the role, the requirements),
 * which is never translated. Before the reading there is none to say, and the
 * screen's goes on; a third language is "", the unknown one.
 */
export function langDaVaga({ lingua }: Pick<Vaga, 'lingua'>): string | undefined {
  if (!lingua) return undefined;
  return lingua === 'outra' ? '' : HTML_LANG[lingua];
}

/** The Vagas, each one a link to its page. It only draws: the page gives it the account's own. */
export async function ListaDeVagas({ vagas }: { vagas: Vaga[] }) {
  const t = TEXTOS_DAS_VAGAS[await linguaAtual()];
  return (
    <ul className="clio-vagas">
      {vagas.map((v) => (
        <li key={v.id}>
          <a href={`/casa/vagas/${v.id}`}>
            <span className="clio-vaga-nome">
              {v.cargo ? <strong lang={langDaVaga(v)}>{v.cargo}</strong> : <strong>{t.semCargo}</strong>}
              {v.empresa && <span className="c-suave">{v.empresa}</span>}
            </span>
            <span className={ETIQUETA[v.estagio]}>{t.situacao[v.estagio]}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
