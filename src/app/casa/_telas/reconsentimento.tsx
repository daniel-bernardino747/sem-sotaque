// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { MUDOU_NO_V2, REACEITE_VERSAO } from '@/conteudo/consentimento';
import type { Sessao } from '@/db';
import { textoParaMostrar } from '@/sessao/texto-mostrado';

import { reaceitarConsentimento } from '../acoes';
import { TEXTOS_DO_ACEITE } from '../_textos/aceite';
import { Selo, TelaDoAceite, TextoDoConsentimento } from './texto-consentimento';

/**
 * For a session that began on consent v1 and is mid-interrogation: what
 * changed, the new text, and a yes or a no. Either way the conversation goes
 * on; a no only turns the evaluator off.
 */
export async function Reconsentimento({ sessao, deNovo }: { sessao: Pick<Sessao, 'id'>; deNovo: boolean }) {
  const mostrado = await textoParaMostrar(sessao.id, REACEITE_VERSAO);
  const t = TEXTOS_DO_ACEITE[mostrado.lingua].reaceite;
  return (
    <TelaDoAceite mostrado={mostrado} deNovo={deNovo} titulo={t.titulo}>
      <p className="c-aviso">
        <strong>{MUDOU_NO_V2[mostrado.lingua]}</strong>
      </p>
      <p>{t.textoInteiro}</p>
      <TextoDoConsentimento versao={mostrado.versao} />
      <form action={reaceitarConsentimento.bind(null, sessao.id)} className="clio-aceite-form">
        <Selo selo={mostrado.selo} />
        <div className="c-botoes c-empilha">
          <button type="submit" name="resposta" value="sim" className="c-botao c-primario">
            {t.sim}
          </button>
          <button type="submit" name="resposta" value="nao" className="c-botao">
            {t.nao}
          </button>
        </div>
      </form>
    </TelaDoAceite>
  );
}
