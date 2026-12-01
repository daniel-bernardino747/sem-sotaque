// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { fechamentoDaSessao, type Sessao } from '@/db';
import { linguaAtual } from '@/lingua/servidor';

import { enviarIndicacoes, enviarOpiniao } from '../acoes';
import { TEXTOS_DO_FIM } from '../_textos/fim';
import { FormularioIndicacao, FormularioOpiniao, SaidaDaSecao } from './fim';

const ID_FIM = 'fim';

/**
 * Below the résumé: the referral and the testimonial (step 22: the founder's
 * price and "pagaria?" left with the free test; their columns stay). Both
 * optional, each sent on its own, neither in the way of the PDF. Clio's face
 * is only at the beginning: never by the testimonial's consent (V14).
 */
export async function FimDaSessao({ sessao }: { sessao: Sessao }) {
  const [{ fechamento, indicacoes }, lingua] = await Promise.all([fechamentoDaSessao(sessao.id), linguaAtual()]);
  const t = TEXTOS_DO_FIM[lingua];
  const opiniaoEnviada = Boolean(fechamento && (fechamento.depoimento || fechamento.comentario));

  return (
    <section id={ID_FIM} className="clio-fim-sessao" aria-labelledby="fim-titulo">
      <div className="c-cartao">
        <img className="c-rosto" src="/clio/clio-rosto.webp" alt="" width={44} height={44} />
        <h2 id="fim-titulo">{t.titulo}</h2>
        <p>{t.texto}</p>
      </div>

      <div className="c-cartao">
        <h3>{t.indicar.titulo}</h3>
        <p>{t.indicar.texto}</p>
        <FormularioIndicacao enviar={enviarIndicacoes.bind(null, sessao.id)} jaIndicou={indicacoes} />
      </div>

      <div className="c-cartao">
        <h3>{t.opiniao.titulo}</h3>
        <FormularioOpiniao enviar={enviarOpiniao.bind(null, sessao.id)} jaEnviou={opiniaoEnviada} />
      </div>

      {sessao.estado === 'pronto' && <SaidaDaSecao alvo={ID_FIM} url={`/casa/fim`} daPagina={sessao.id} />}
    </section>
  );
}
