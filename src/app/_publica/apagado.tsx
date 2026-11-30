// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Lingua } from '@/lingua';

import { TEXTOS_PUBLICOS } from './_textos/publica';
import { MolduraPublica } from './moldura';

/**
 * After "Apagar meus dados", the whole page, frame included. `/apagado` (with
 * an account, step 20) says the account went too. A v0 link erased before
 * there were accounts says the link opens nothing: it still has the old
 * screen (`casa/_telas/apagado.tsx`), and #26 moves it here. In MODO=local
 * (step 23) there is no account: the home starts over, empty, and the page
 * says so. Clio's face is never here (V14).
 */
export function DadosApagados({ lingua, deConta = false, local = false }: { lingua: Lingua; deConta?: boolean; local?: boolean }) {
  const t = TEXTOS_PUBLICOS[lingua].apagado;
  return (
    <MolduraPublica lingua={lingua}>
      <h1>{t.titulo}</h1>
      {local ? (
        <>
          <p>{t.texto}</p>
          <div className="c-botoes c-empilha">
            <a className="c-botao c-primario" href="/casa">
              {t.comecar}
            </a>
          </div>
        </>
      ) : (
        <>
          <p>
            {t.texto} {deConta ? t.comConta : t.comLink}
          </p>
          <p>{t.obrigado}</p>
        </>
      )}
    </MolduraPublica>
  );
}
