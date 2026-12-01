// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { CONSENTIMENTO_VERSAO } from '@/conteudo/consentimento';
import type { Sessao } from '@/db';
import { textoParaMostrar } from '@/sessao/texto-mostrado';

import { aceitarConsentimento } from '../acoes';
import { TEXTOS_DO_ACEITE } from '../_textos/aceite';
import { BotaoEnviar } from './botao-enviar';
import { CaixaDoAceite, RestoDoTexto, Selo, TelaDoAceite, TextoDoConsentimento } from './texto-consentimento';

export async function Consentimento({ sessao, deNovo }: { sessao: Pick<Sessao, 'id'>; deNovo: boolean }) {
  const mostrado = await textoParaMostrar(sessao.id, CONSENTIMENTO_VERSAO);
  const t = TEXTOS_DO_ACEITE[mostrado.lingua];
  return (
    <TelaDoAceite mostrado={mostrado} deNovo={deNovo} titulo={t.comecar.titulo}>
      <p>{t.comecar.abertura}</p>
      <p>{t.comecar.linguas}</p>
      <ul>
        {t.comecar.oQueEsperar.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <TextoDoConsentimento versao={mostrado.versao} />
      <RestoDoTexto lingua={mostrado.lingua} />
      <form action={aceitarConsentimento.bind(null, sessao.id)} className="clio-aceite-form">
        <Selo selo={mostrado.selo} />
        <CaixaDoAceite lingua={mostrado.lingua} />
        {/* Its own consent (step 22): unticked, never required, and it can be turned off in the Conta. */}
        <label className="c-opcao">
          <input type="checkbox" name="pode_ler" value="sim" />
          <span>
            {t.podeLer} <small className="c-suave c-pequeno clio-aceite-dica">{t.podeLerDica}</small>
          </span>
        </label>
        <div className="c-botoes c-empilha">
          <BotaoEnviar pendente={t.comecar.enviando} className="c-botao c-primario">
            {t.comecar.botao}
          </BotaoEnviar>
        </div>
      </form>
    </TelaDoAceite>
  );
}
