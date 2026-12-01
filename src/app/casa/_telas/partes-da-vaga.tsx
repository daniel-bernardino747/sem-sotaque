// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { VagaComRequisitos } from '@/db';
import { linguaAtual } from '@/lingua/servidor';

import { confirmarVaga } from '../acoes';
import { TEXTOS_DAS_VAGAS } from '../_textos/vagas';
import { ConfirmarVaga } from './confirmar-vaga';
import { langDaVaga } from './lista-de-vagas';

import './vagas.css';

// What a Vaga shows both before it is confirmed (`VagaEntrando`) and after (`Vaga`).

/** The role, in the posting's language, and the company. */
export async function NomeDaVaga({ vaga }: { vaga: VagaComRequisitos }) {
  const t = TEXTOS_DAS_VAGAS[await linguaAtual()].lida;
  return (
    <div className="clio-vaga-nome">
      {vaga.cargo ? <h1 lang={langDaVaga(vaga)}>{vaga.cargo}</h1> : <h1>{t.semCargo}</h1>}
      {vaga.empresa && <p className="c-suave">{vaga.empresa}</p>}
    </div>
  );
}

/** The posting is in Portuguese; the résumé is always in English. */
export async function AvisoDeVagaEmPortugues({ vaga }: { vaga: VagaComRequisitos }) {
  if (vaga.lingua !== 'pt') return null;
  return <p className="c-aviso">{TEXTOS_DAS_VAGAS[await linguaAtual()].lida.emPortugues}</p>;
}

/** What the reading found: how much of it the person had already told. */
export async function ResumoDosPedidos({ vaga }: { vaga: VagaComRequisitos }) {
  const t = TEXTOS_DAS_VAGAS[await linguaAtual()].lida;
  const cobertos = vaga.requisitos.filter((r) => !r.lacuna);
  return (
    <>
      <p>{t.resumo(vaga.requisitos.length, cobertos.length)}</p>
      {cobertos.length > 0 && (
        <details className="clio-vaga-cobertos">
          <summary>{t.cobertos}</summary>
          <ul lang={langDaVaga(vaga)}>
            {cobertos.map((r) => (
              <li key={r.id}>{r.texto}</li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
}

/** The company, the role and the gaps, to confirm or to change. */
export function ConferirVaga({ sessaoId, vaga }: { sessaoId: string; vaga: VagaComRequisitos }) {
  const lacunas = vaga.requisitos.filter((r) => r.lacuna);
  return (
    <ConfirmarVaga
      confirmar={confirmarVaga.bind(null, sessaoId, vaga.id)}
      empresa={vaga.empresa}
      cargo={vaga.cargo}
      lacunas={lacunas.map((l) => ({ id: l.id, texto: l.texto, obrigatorio: l.tipo === 'obrigatorio', resposta: l.resposta }))}
      lang={langDaVaga(vaga)}
    />
  );
}
