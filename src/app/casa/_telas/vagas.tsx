// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { cobertura as coberturaDoCorpus, emRetomada, estadoDoPlano } from '@/avaliador';
import { corpusDaSessao, vagasAbertas, vagasDaSessao, type Sessao } from '@/db';
import { linguaAtual } from '@/lingua/servidor';

import { CAMINHO } from '../_menu';
import { TEXTOS_DAS_VAGAS } from '../_textos/vagas';
import { ListaDeVagas } from './lista-de-vagas';

import './vagas.css';

/**
 * Vagas (`/casa/vagas`, V4, V5): the list, the empty one, or what is missing
 * before they open (P5). Opening it writes nothing (V6), so it asks
 * `vagasAbertas`, never `vagasLiberadas`.
 */
export async function Vagas({ sessao }: { sessao: Sessao }) {
  const [abertas, vagas, lingua] = await Promise.all([vagasAbertas(sessao.id), vagasDaSessao(sessao.id), linguaAtual()]);
  const t = TEXTOS_DAS_VAGAS[lingua];
  const achei = (
    <a className="c-botao c-primario" href="/casa/vagas/nova">
      {t.achei}
    </a>
  );

  return (
    <>
      <div className="c-linha">
        <h1>{t.titulo}</h1>
        {abertas && vagas.length > 0 && achei}
      </div>
      {!abertas && <OQueFalta sessao={sessao} />}
      {vagas.length > 0 && <ListaDeVagas vagas={vagas} />}
      {abertas && vagas.length === 0 && (
        <section className="c-cartao clio-vagas-centro">
          <img className="clio-vagas-rosto clio-grande" src="/clio/clio-rosto.webp" alt="" width={88} height={88} />
          <h2>{t.vazia.titulo}</h2>
          <p>{t.vazia.texto}</p>
          {achei}
        </section>
      )}
    </>
  );
}

/** What opens the Vagas, how far the person is, and the one way on from here. */
async function OQueFalta({ sessao }: { sessao: Sessao }) {
  const [plano, corpus, lingua] = await Promise.all([estadoDoPlano(sessao.id), corpusDaSessao(sessao.id), linguaAtual()]);
  const t = TEXTOS_DAS_VAGAS[lingua].falta;
  // Before the first checkpoint there is no plan: counted as the home does.
  const coberto = plano?.cobertura ?? coberturaDoCorpus(corpus);
  // Once the interview ended, what is missing is the résumé.
  const [caminho, texto] = emRetomada(sessao.estado)
    ? [CAMINHO.curriculo, t.verCurriculo]
    : [CAMINHO.conversa, sessao.estado === 'consentiu' ? t.comecar : t.continuar];

  return (
    <section className="c-cartao">
      <img className="clio-vagas-rosto" src="/clio/clio-rosto.webp" alt="" width={44} height={44} />
      <h2>{t.titulo}</h2>
      <p className="c-linha c-pequeno">
        <span className="c-suave">{t.cobertura}</span> <strong>{`${coberto}%`}</strong>
      </p>
      <div className="clio-vagas-barra" aria-hidden="true">
        <span style={{ width: `${coberto}%` }} />
      </div>
      <p>{t.texto}</p>
      <div className="c-botoes c-empilha">
        <a className="c-botao c-primario" href={caminho}>
          {texto}
        </a>
      </div>
    </section>
  );
}
