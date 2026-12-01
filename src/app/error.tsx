// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

'use client';

import { useEffect } from 'react';

import { useAbrirDeNovo } from '@/erros/abrir-de-novo';
import { enviarRelato, relatoDoNavegador } from '@/erros/relato';
import { useLingua } from '@/lingua/cliente';

import { TEXTOS_PUBLICOS } from './_publica/_textos/publica';
import { MolduraPublica } from './_publica/moldura';

/**
 * A screen that broke (step 26). It shows nothing of the error. The report
 * carries Next's digest, the same the server's error was recorded with, so
 * the panel ties the two.
 */
export default function DeuErrado({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const lingua = useLingua();
  const t = TEXTOS_PUBLICOS[lingua].erro;
  const abrirDeNovo = useAbrirDeNovo(reset);
  useEffect(() => {
    enviarRelato(relatoDoNavegador('limite', error, window.location.pathname));
  }, [error]);
  return (
    <MolduraPublica lingua={lingua}>
      <h1>{t.titulo}</h1>
      <p>{t.texto}</p>
      <div className="c-botoes c-empilha">
        <button type="button" className="c-botao c-primario" onClick={abrirDeNovo}>
          {t.deNovo}
        </button>
        <a className="c-botao" href="/casa">
          {t.voltar}
        </a>
      </div>
    </MolduraPublica>
  );
}
