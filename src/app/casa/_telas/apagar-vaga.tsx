// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

'use client';

import { useState } from 'react';

import { useLingua } from '@/lingua/cliente';

import { TEXTOS_DAS_VAGAS } from '../_textos/vagas';
import { BotaoEnviar } from './botao-enviar';

/** The classes of each look. The old one is the confirmed Vaga's, until #30. */
const CLASSES = {
  antigo: { abrir: 'discreto', caixa: 'confirmar-apagar', botoes: 'botoes', confirmar: 'perigo', cancelar: undefined },
  novo: {
    abrir: 'c-link c-risco',
    caixa: 'c-aviso c-alerta',
    botoes: 'c-botoes c-empilha',
    confirmar: 'c-botao c-perigo',
    cancelar: 'c-botao',
  },
};

/** "Apagar esta vaga", in two steps on the page, like "Apagar meus dados". */
export function ApagarVaga({ apagar, visual = 'antigo' }: { apagar: () => Promise<void>; visual?: keyof typeof CLASSES }) {
  const t = TEXTOS_DAS_VAGAS[useLingua()].apagar;
  const [confirmando, setConfirmando] = useState(false);
  // As in `ApagarDados`: in the new look the focus goes along, always to a button that erases nothing.
  const [desistiu, setDesistiu] = useState(false);
  const c = CLASSES[visual];
  const novo = visual === 'novo';

  if (!confirmando) {
    return (
      <button type="button" className={c.abrir} autoFocus={novo && desistiu} onClick={() => setConfirmando(true)}>
        {t.abrir}
      </button>
    );
  }

  return (
    <form action={apagar} className={c.caixa} role="alertdialog" aria-labelledby="apagar-vaga-titulo">
      <p id="apagar-vaga-titulo">
        <strong>{t.titulo}</strong> {t.texto}
      </p>
      <div className={c.botoes}>
        <BotaoEnviar pendente={t.apagando} className={c.confirmar}>
          {t.confirmar}
        </BotaoEnviar>
        <button
          type="button"
          className={c.cancelar}
          autoFocus={novo}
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
