// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { filaAberta } from '@/avaliador';
import { corpusDaSessao, type Sessao } from '@/db';
import { linguaAtual } from '@/lingua/servidor';

import { contarAlgo, continuarConversa } from '../acoes';
import { TEXTOS_DA_CONVERSA } from '../_textos/conversa';
import { BotaoEnviar } from './botao-enviar';

/**
 * The conversation once it ended (V6): what is still open, and the buttons
 * that open it again. Showing it writes nothing, and it has no chat, which
 * would go on by itself.
 */
export async function ConversaParada({ sessao }: { sessao: Sessao }) {
  const [lingua, corpus] = await Promise.all([linguaAtual(), corpusDaSessao(sessao.id)]);
  const t = TEXTOS_DA_CONVERSA[lingua];
  const abertas = filaAberta(corpus).length;
  return (
    <>
      <h1>{t.titulo}</h1>
      <section className="c-cartao c-centro">
        <img className="c-rosto c-grande" src="/clio/clio-rosto.webp" alt="" width={88} height={88} />
        <h2>{t.parada.titulo}</h2>
        <p>{t.parada.texto(abertas)}</p>
        <div className="c-botoes c-empilha">
          {abertas > 0 && (
            <form action={continuarConversa}>
              <BotaoEnviar pendente={t.parada.abrindo} className="c-botao c-primario">
                {t.parada.continuar}
              </BotaoEnviar>
            </form>
          )}
          <form action={contarAlgo}>
            <BotaoEnviar pendente={t.parada.abrindo} className={abertas > 0 ? 'c-botao' : 'c-botao c-primario'}>
              {t.parada.contarNovo}
            </BotaoEnviar>
          </form>
        </div>
      </section>
    </>
  );
}
