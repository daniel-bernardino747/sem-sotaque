// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { CONSENTIMENTO_VERSAO } from '@/conteudo/consentimento';
import type { Sessao } from '@/db';
import { textoParaMostrar } from '@/sessao/texto-mostrado';

import { aceitarTudo } from '../acoes';
import { TEXTOS_DO_ACEITE } from '../_textos/aceite';
import { BotaoEnviar } from './botao-enviar';
import { CaixaDoAceite, RestoDoTexto, Selo, TelaDoAceite, TextoDoConsentimento } from './texto-consentimento';

/**
 * For who subscribed after the free round (step 30): the whole consent in
 * place of the round's. No reading box: that choice stays as it was, and the
 * Conta turns it on and off.
 */
export async function ConsentimentoCompleto({ sessao, deNovo }: { sessao: Pick<Sessao, 'id'>; deNovo: boolean }) {
  const mostrado = await textoParaMostrar(sessao.id, CONSENTIMENTO_VERSAO);
  const t = TEXTOS_DO_ACEITE[mostrado.lingua].completo;
  return (
    <TelaDoAceite mostrado={mostrado} deNovo={deNovo} titulo={t.titulo}>
      <p>{t.abertura}</p>
      <TextoDoConsentimento versao={mostrado.versao} />
      <RestoDoTexto lingua={mostrado.lingua} />
      <form action={aceitarTudo.bind(null, sessao.id)} className="clio-aceite-form">
        <Selo selo={mostrado.selo} />
        <CaixaDoAceite lingua={mostrado.lingua} />
        <div className="c-botoes c-empilha">
          <BotaoEnviar pendente={t.enviando} className="c-botao c-primario">
            {t.botao}
          </BotaoEnviar>
        </div>
      </form>
    </TelaDoAceite>
  );
}
