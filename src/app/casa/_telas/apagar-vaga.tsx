// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

'use client';

import { useState } from 'react';

import { useLingua } from '@/lingua/cliente';

import { TEXTOS_DAS_VAGAS } from '../_textos/vagas';
import { BotaoEnviar } from './botao-enviar';

/** "Apagar esta vaga", in two steps on the page, like "Apagar meus dados". */
export function ApagarVaga({ apagar }: { apagar: () => Promise<void> }) {
  const t = TEXTOS_DAS_VAGAS[useLingua()].apagar;
  const [confirmando, setConfirmando] = useState(false);
  // As in `ApagarDados`: the focus goes along, always to a button that erases nothing.
  const [desistiu, setDesistiu] = useState(false);

  if (!confirmando) {
    return (
      <button type="button" className="c-link c-risco" autoFocus={desistiu} onClick={() => setConfirmando(true)}>
        {t.abrir}
      </button>
    );
  }

  return (
    <form action={apagar} className="c-aviso c-alerta" role="alertdialog" aria-labelledby="apagar-vaga-titulo">
      <p id="apagar-vaga-titulo">
        <strong>{t.titulo}</strong> {t.texto}
      </p>
      <div className="c-botoes c-empilha">
        <BotaoEnviar pendente={t.apagando} className="c-botao c-perigo">
          {t.confirmar}
        </BotaoEnviar>
        <button
          type="button"
          className="c-botao"
          autoFocus
          onClick={() => {
            setDesistiu(true);
            setConfirmando(false);
          }}
        >
          {t.cancelar}
        </button>
      </div>
    </form>
  );
}
