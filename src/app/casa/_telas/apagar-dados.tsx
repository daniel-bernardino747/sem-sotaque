// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

'use client';

import { useActionState, useId, useState } from 'react';

import { useLingua } from '@/lingua/cliente';

import type { EstadoApagar } from '../acoes';
import { TEXTOS_DE_APAGAR, type TextosDeApagar } from '../_textos/apagar';
import { BotaoEnviar } from './botao-enviar';

/**
 * What the confirmation says. `comConta`: hosted, where the account goes with
 * the data; MODO=local has no account to speak of (step 23).
 */
export function avisoDeApagar(
  t: TextosDeApagar,
  { comConta, cancelaAssinatura }: { comConta: boolean; cancelaAssinatura: boolean },
): string {
  return [comConta ? t.someComConta : t.some, cancelaAssinatura && t.assinatura, t.semVolta].filter(Boolean).join(' ');
}

/**
 * "Apagar meus dados", in two steps on the page itself (no browser dialog): the
 * first tap only says what will happen, the second erases. With a live
 * subscription, it says first that the subscription is canceled now (decision 5).
 * With a Corpus, it offers the file before erasing (step 27, C6).
 */
export function ApagarDados({
  apagar,
  cancelaAssinatura,
  comConta,
  baixarAntes = false,
}: {
  apagar: (anterior: EstadoApagar, form: FormData) => Promise<EstadoApagar>;
  cancelaAssinatura: boolean;
  comConta: boolean;
  /** The session has a Corpus to take. */
  baixarAntes?: boolean;
}) {
  const t = TEXTOS_DE_APAGAR[useLingua()];
  // The Conta has two of these: its own and the foot's.
  const idDoTitulo = useId();
  const [confirmando, setConfirmando] = useState(false);
  // Each step takes the place of the button that had the focus: the focus
  // goes along, always to a button that erases nothing.
  const [desistiu, setDesistiu] = useState(false);
  const [estado, acao] = useActionState(apagar, { erro: false });

  if (!confirmando) {
    return (
      <button type="button" className="c-link c-risco" autoFocus={desistiu} onClick={() => setConfirmando(true)}>
        {t.apagar}
      </button>
    );
  }

  return (
    <form action={acao} className="c-aviso c-alerta" role="alertdialog" aria-labelledby={idDoTitulo}>
      <p id={idDoTitulo}>
        <strong>{t.titulo}</strong> {avisoDeApagar(t, { comConta, cancelaAssinatura })}
      </p>
      {baixarAntes && (
        <p>
          {t.baixar.antes}
          <a href="/casa/exportar/arquivo" download className="c-link">
            {t.baixar.link}
          </a>
          {t.baixar.depois}
        </p>
      )}
      {estado.erro && (
        <p className="c-erro" role="alert">
          {t.erro}
        </p>
      )}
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
