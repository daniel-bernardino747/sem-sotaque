// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { aceitarTudo } from '../acoes';
import { BotaoEnviar } from './botao-enviar';
import { TextoDoConsentimento } from './texto-consentimento';

/**
 * For who subscribed after the free round (step 30): the whole consent in
 * place of the round's. No reading box: that choice stays as it was, and the
 * home turns it on and off.
 */
export function ConsentimentoCompleto({ sessaoId }: { sessaoId: string }) {
  return (
    <>
      <h1>Antes de continuar</h1>
      <p>
        Na rodada grátis, você aceitou um texto só para ela. Agora que você assinou, vale o texto do produto inteiro. A
        sua escolha sobre a leitura continua a mesma, e dá para mudar na sua página.
      </p>
      <TextoDoConsentimento />
      <p className="dados-intro">
        O resto está nos <a href="/termos">termos de uso</a> e na <a href="/privacidade">política de privacidade</a>.
      </p>
      <form action={aceitarTudo.bind(null, sessaoId)} className="consentimento">
        <label className="caixa">
          <input type="checkbox" name="aceito" value="sim" required />
          <span>Li e concordo com o que está escrito acima.</span>
        </label>
        <BotaoEnviar pendente="Continuando…">Continuar</BotaoEnviar>
      </form>
    </>
  );
}
