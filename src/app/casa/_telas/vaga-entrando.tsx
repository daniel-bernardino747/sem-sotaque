// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { VagaComRequisitos } from '@/db';
import { linguaAtual } from '@/lingua/servidor';

import { apagarVaga, lerDeNovo } from '../acoes';
import { TEXTOS_DAS_VAGAS } from '../_textos/vagas';
import { ApagarVaga } from './apagar-vaga';
import { BotaoEnviar } from './botao-enviar';
import { AvisoDeVagaEmPortugues, ConferirVaga, NomeDaVaga, ResumoDosPedidos } from './partes-da-vaga';
import { Recarregar } from './recarregar';
import { TodasAsVagas } from './vaga-nova';

import './vagas.css';

/**
 * A Vaga on its way in (`/casa/vagas/<id>`), until it is confirmed: the
 * reading running (the page reloads until it is done), the reading failed, or
 * read, with the company, the role and the gaps to confirm. "Apagar esta
 * vaga" is there in every stage. Once confirmed, it is `Vaga`.
 */
export async function VagaEntrando({ sessaoId, vaga }: { sessaoId: string; vaga: VagaComRequisitos }) {
  return (
    <>
      <TodasAsVagas />
      {vaga.estagio === 'lendo' ? (
        <Lendo />
      ) : vaga.estagio === 'leitura_falhou' ? (
        <Falhou sessaoId={sessaoId} id={vaga.id} />
      ) : (
        <Lida sessaoId={sessaoId} vaga={vaga} />
      )}
      <div>
        <ApagarVaga apagar={apagarVaga.bind(null, sessaoId, vaga.id)} />
      </div>
    </>
  );
}

async function Lendo() {
  const t = TEXTOS_DAS_VAGAS[await linguaAtual()];
  return (
    <section className="c-cartao c-centro">
      <Recarregar />
      <img className="c-rosto c-grande" src="/clio/clio-rosto.webp" alt="" width={88} height={88} />
      <h1>{t.situacao.lendo}</h1>
      <p role="status">{t.lendo.texto}</p>
      <p className="c-suave c-pequeno">{t.lendo.aviso}</p>
    </section>
  );
}

/** Never with Clio's face (V14). */
async function Falhou({ sessaoId, id }: { sessaoId: string; id: string }) {
  const t = TEXTOS_DAS_VAGAS[await linguaAtual()].falhou;
  return (
    <section className="c-aviso c-alerta">
      <div role="alert" className="clio-vaga-falhou">
        <h1>{t.titulo}</h1>
        <p>{t.texto}</p>
      </div>
      <form action={lerDeNovo.bind(null, sessaoId, id)}>
        <BotaoEnviar pendente={t.comecando} className="c-botao">
          {t.tentar}
        </BotaoEnviar>
      </form>
    </section>
  );
}

function Lida({ sessaoId, vaga }: { sessaoId: string; vaga: VagaComRequisitos }) {
  return (
    <>
      <NomeDaVaga vaga={vaga} />
      <AvisoDeVagaEmPortugues vaga={vaga} />
      <ResumoDosPedidos vaga={vaga} />
      <ConferirVaga sessaoId={sessaoId} vaga={vaga} />
    </>
  );
}
