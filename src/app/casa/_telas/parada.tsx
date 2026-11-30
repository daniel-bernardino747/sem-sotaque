// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { filaAberta } from '@/avaliador';
import { corpusDaSessao, mensagensDaSessao, type Sessao } from '@/db';
import { linguaAtual } from '@/lingua/servidor';

import { contarAlgo, continuarConversa } from '../acoes';
import { CAMINHO } from '../_menu';
import { TEXTOS_DA_CONVERSA } from '../_textos/conversa';
import { BotaoEnviar } from './botao-enviar';

/**
 * The conversation once it ended (V6): what is still open, and the buttons
 * that open it again. Showing it writes nothing, and it has no chat, which
 * would go on by itself. With the first résumé still owed (`gerando`), it
 * leads there instead, and starts no generation.
 */
export async function ConversaParada({ sessao }: { sessao: Sessao }) {
  const [lingua, corpus, mensagens] = await Promise.all([
    linguaAtual(),
    corpusDaSessao(sessao.id),
    mensagensDaSessao(sessao.id),
  ]);
  const t = TEXTOS_DA_CONVERSA[lingua];
  if (sessao.estado === 'gerando') {
    return (
      <>
        <h1>{t.titulo}</h1>
        <section className="c-cartao c-centro">
          <img className="c-rosto c-grande" src="/clio/clio-rosto.webp" alt="" width={88} height={88} />
          <h2>{t.parada.falta.titulo}</h2>
          <p>{t.parada.falta.texto}</p>
          <a className="c-botao c-primario" href={CAMINHO.curriculo}>
            {t.parada.falta.ir}
          </a>
        </section>
      </>
    );
  }
  const abertas = filaAberta(corpus).length;
  // Only the end shown here is opened again: not one from another tab.
  const vista = <input type="hidden" name="vista" value={mensagens.length} />;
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
              {vista}
              <BotaoEnviar pendente={t.parada.abrindo} className="c-botao c-primario">
                {t.parada.continuar}
              </BotaoEnviar>
            </form>
          )}
          <form action={contarAlgo}>
            {vista}
            <BotaoEnviar pendente={t.parada.abrindo} className={abertas > 0 ? 'c-botao' : 'c-botao c-primario'}>
              {t.parada.contarNovo}
            </BotaoEnviar>
          </form>
        </div>
      </section>
    </>
  );
}
