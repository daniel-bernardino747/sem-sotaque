// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { VagaComRequisitos } from '@/db';
import { linguaAtual } from '@/lingua/servidor';

import { apagarVaga, confirmarVaga, lerDeNovo } from '../acoes';
import { TEXTOS_DAS_VAGAS } from '../_textos/vagas';
import { ApagarVaga } from './apagar-vaga';
import { BotaoEnviar } from './botao-enviar';
import { ConfirmarVaga } from './confirmar-vaga';
import { langDaVaga } from './lista-de-vagas';
import { Recarregar } from './recarregar';
import { TodasAsVagas } from './vaga-nova';

import './vagas.css';

/**
 * A Vaga on its way in (`/casa/vagas/<id>`), until it is confirmed: the
 * reading running (the page reloads until it is done), the reading failed, or
 * read, with the company, the role and the gaps to confirm. "Apagar esta
 * vaga" is there in every stage. Once confirmed, it is `Vaga`.
 */
export async function VagaEntrando({ vaga }: { vaga: VagaComRequisitos }) {
  return (
    <>
      <TodasAsVagas />
      {vaga.estagio === 'lendo' ? <Lendo /> : vaga.estagio === 'leitura_falhou' ? <Falhou id={vaga.id} /> : <Lida vaga={vaga} />}
      <div>
        <ApagarVaga apagar={apagarVaga.bind(null, vaga.id)} visual="novo" />
      </div>
    </>
  );
}

async function Lendo() {
  const t = TEXTOS_DAS_VAGAS[await linguaAtual()];
  return (
    <section className="c-cartao clio-vagas-centro">
      <Recarregar />
      <img className="clio-vagas-rosto clio-grande" src="/clio/clio-rosto.webp" alt="" width={88} height={88} />
      <h1>{t.situacao.lendo}</h1>
      <p role="status">{t.lendo.texto}</p>
      <p className="c-suave c-pequeno">{t.lendo.aviso}</p>
    </section>
  );
}

/** Never with Clio's face (V14). */
async function Falhou({ id }: { id: string }) {
  const t = TEXTOS_DAS_VAGAS[await linguaAtual()].falhou;
  return (
    <section className="c-aviso c-alerta">
      <div role="alert" className="clio-vaga-falhou">
        <h1>{t.titulo}</h1>
        <p>{t.texto}</p>
      </div>
      <form action={lerDeNovo.bind(null, id)}>
        <BotaoEnviar pendente={t.comecando} className="c-botao">
          {t.tentar}
        </BotaoEnviar>
      </form>
    </section>
  );
}

async function Lida({ vaga }: { vaga: VagaComRequisitos }) {
  const t = TEXTOS_DAS_VAGAS[await linguaAtual()].lida;
  const lang = langDaVaga(vaga);
  const cobertos = vaga.requisitos.filter((r) => !r.lacuna);
  const lacunas = vaga.requisitos.filter((r) => r.lacuna);
  return (
    <>
      <div className="clio-vaga-nome">
        {vaga.cargo ? <h1 lang={lang}>{vaga.cargo}</h1> : <h1>{t.semCargo}</h1>}
        {vaga.empresa && <p className="c-suave">{vaga.empresa}</p>}
      </div>

      {vaga.lingua === 'pt' && <p className="c-aviso">{t.emPortugues}</p>}

      <p>{t.resumo(vaga.requisitos.length, cobertos.length)}</p>
      {cobertos.length > 0 && (
        <details className="clio-vaga-cobertos">
          <summary>{t.cobertos}</summary>
          <ul lang={lang}>
            {cobertos.map((r) => (
              <li key={r.id}>{r.texto}</li>
            ))}
          </ul>
        </details>
      )}

      <ConfirmarVaga
        confirmar={confirmarVaga.bind(null, vaga.id)}
        empresa={vaga.empresa}
        cargo={vaga.cargo}
        lacunas={lacunas.map((l) => ({ id: l.id, texto: l.texto, obrigatorio: l.tipo === 'obrigatorio', resposta: l.resposta }))}
        visual="novo"
        lang={lang}
      />
    </>
  );
}
