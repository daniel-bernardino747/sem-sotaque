// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { ReactNode } from 'react';

import { emRetomada } from '@/avaliador';
import {
  cabecalhoDaSessao,
  corpusMudou,
  curriculoEntregue,
  emAndamento,
  ultimaGeracao,
  versoesEntregues,
  type Sessao,
} from '@/db';
import type { Violacoes } from '@/geracao/pipeline';
import { garantirGeracao } from '@/geracao/segundo-plano';
import { linguaAtual } from '@/lingua/servidor';

import { enviarCabecalho, gerarDeNovo, tentarDeNovo } from '../acoes';
import { CAMINHO } from '../_menu';
import { TEXTOS_DO_CURRICULO } from '../_textos/curriculo';
import { AvisoDoCaminho } from './aviso-do-caminho';
import { BotaoEnviar } from './botao-enviar';
import { FormularioCabecalho } from './cabecalho';
import { Escrevendo } from './escrevendo';
import { FimDaSessao } from './fim-da-sessao';
import { enderecoDoPdf, ListaDeVersoes, VersoesProntas } from './versoes';

import './curriculo.css';

/**
 * The general résumé around the map (V11). Above it, the PDF, or what there is
 * in its place: what is missing, the header form, the waiting screen or the
 * failure, these two with the Versions ready before. Below it, with the newest
 * Version ready, the older ones, the header and the end of the session. `mapa` (zoom.tsx) is always there.
 */
export async function Curriculo({ sessao, mapa }: { sessao: Sessao; mapa: ReactNode }) {
  const lingua = await linguaAtual();
  const t = TEXTOS_DO_CURRICULO[lingua];
  if (!emRetomada(sessao.estado)) {
    return (
      <>
        <h1>{t.titulo}</h1>
        <section className="c-cartao c-centro">
          <img className="c-rosto c-grande" src="/clio/clio-rosto.webp" alt="" width={88} height={88} />
          <h2>{t.falta.titulo}</h2>
          <p>{t.falta.texto}</p>
          <a className="c-botao c-primario" href={CAMINHO.conversa}>
            {sessao.estado === 'consentiu' ? t.falta.comecar : t.falta.continuar}
          </a>
        </section>
        {mapa}
      </>
    );
  }

  const [geracao, cabecalho] = await Promise.all([ultimaGeracao(sessao.id), cabecalhoDaSessao(sessao.id)]);
  if (!geracao) {
    return (
      <>
        <h1>{t.titulo}</h1>
        <section className="c-cartao">
          <h2>{t.topo.falta}</h2>
          <p>{t.topo.faltaTexto}</p>
          <FormularioCabecalho enviar={enviarCabecalho} inicial={valoresDo(cabecalho)} />
        </section>
        {mapa}
      </>
    );
  }
  if (geracao.erro) {
    return (
      <>
        <h1>{t.titulo}</h1>
        <section className="c-aviso c-alerta" role="alert">
          <h2>{t.falhou.titulo}</h2>
          <p>{t.falhou.texto}</p>
          <AvisoDoCaminho erro={geracao.erro} lingua={lingua} />
          <form action={tentarDeNovo}>
            <BotaoEnviar pendente={t.falhou.recomecando} className="c-botao">
              {t.falhou.tentar}
            </BotaoEnviar>
          </form>
        </section>
        <VersoesProntas geracao={geracao} />
        {mapa}
      </>
    );
  }
  if (emAndamento(geracao)) {
    // Resumes a run the server lost (a restart); does nothing while one is running.
    await garantirGeracao(sessao.id);
    return (
      <>
        <h1>{t.titulo}</h1>
        <Escrevendo etapa={geracao.etapa} />
        <VersoesProntas geracao={geracao} />
        {mapa}
      </>
    );
  }

  const [curriculo, versoes, mudou] = await Promise.all([
    curriculoEntregue(sessao.id),
    versoesEntregues(sessao.id),
    corpusMudou(sessao.id),
  ]);
  if (!curriculo) {
    return (
      <>
        <h1>{t.titulo}</h1>
        <p className="c-aviso c-alerta">{t.semPdf}</p>
        {mapa}
      </>
    );
  }
  const violacoes = curriculo.selection.violacoes as Partial<Violacoes>;
  const pdf = enderecoDoPdf(curriculo.versao);
  const anteriores = versoes.filter((v) => v.versao !== curriculo.versao);
  // One at a time on the screen: with what changed, or beside the versions (P7).
  const deNovo = (
    <form action={gerarDeNovo}>
      <BotaoEnviar pendente={t.comecando} className={mudou ? 'c-botao c-primario' : 'c-botao'}>
        {t.gerarDeNovo}
      </BotaoEnviar>
    </form>
  );

  return (
    <>
      <h1>{t.titulo}</h1>
      {mudou && (
        <section className="c-cartao clio-curriculo-mudou" role="status">
          <p>
            <strong>{t.mudou}</strong>
          </p>
          {deNovo}
        </section>
      )}
      <div className="c-botoes">
        <a href={`${pdf}&baixar=1`} download="resume.pdf" className={mudou ? 'c-botao' : 'c-botao c-primario'}>
          {t.baixar}
        </a>
        <a href={pdf} target="_blank" rel="noopener" className="c-botao">
          {t.abrir}
        </a>
      </div>
      <p className="c-suave c-pequeno">{t.teste}</p>
      {violacoes.preenchimento_insuficiente && <p>{t.curta}</p>}

      {mapa}

      <section className="c-cartao" aria-labelledby="versoes-titulo">
        <div className="c-linha">
          <h2 id="versoes-titulo">{t.versoes}</h2>
          {!mudou && deNovo}
        </div>
        {anteriores.length > 0 ? (
          <ListaDeVersoes versoes={anteriores} />
        ) : (
          <p className="c-suave">{t.primeira}</p>
        )}
        <details className="clio-curriculo-topo">
          <summary>{t.topo.mudar}</summary>
          <FormularioCabecalho enviar={enviarCabecalho} inicial={valoresDo(cabecalho)} rotulo={t.topo.salvar} />
        </details>
      </section>

      <FimDaSessao sessao={sessao} />
    </>
  );
}

const valoresDo = (c: Awaited<ReturnType<typeof cabecalhoDaSessao>>): Record<string, string> =>
  c ? { nome: c.nome, email: c.email, linkedin: c.linkedin, github: c.github ?? '', local: c.local } : {};
