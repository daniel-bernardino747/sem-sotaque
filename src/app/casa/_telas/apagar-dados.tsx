// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

'use client';

import { useActionState, useId, useState } from 'react';

import { useLingua } from '@/lingua/cliente';

import type { EstadoApagar } from '../acoes';
import { TEXTOS_DE_APAGAR, type TextosDeApagar } from '../_textos/apagar';
import { BotaoEnviar } from './botao-enviar';

/** The classes of each look. The old one goes away with the old frame (#36). */
const CLASSES = {
  antigo: { abrir: 'discreto', caixa: 'confirmar-apagar', erro: 'erro', botoes: 'botoes', confirmar: 'perigo', cancelar: undefined, baixar: undefined },
  novo: {
    abrir: 'c-link c-risco',
    caixa: 'c-aviso c-alerta',
    erro: 'c-erro',
    botoes: 'c-botoes c-empilha',
    confirmar: 'c-botao c-perigo',
    cancelar: 'c-botao',
    baixar: 'c-link',
  },
};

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
  visual = 'antigo',
}: {
  apagar: (anterior: EstadoApagar, form: FormData) => Promise<EstadoApagar>;
  cancelaAssinatura: boolean;
  comConta: boolean;
  /** The session has a Corpus to take. */
  baixarAntes?: boolean;
  visual?: keyof typeof CLASSES;
}) {
  const t = TEXTOS_DE_APAGAR[useLingua()];
  // The Conta has two of these: its own and the foot's.
  const idDoTitulo = useId();
  const [confirmando, setConfirmando] = useState(false);
  // Each step takes the place of the button that had the focus: in the new
  // look the focus goes along, always to a button that erases nothing.
  const [desistiu, setDesistiu] = useState(false);
  const c = CLASSES[visual];
  const novo = visual === 'novo';
  const [estado, acao] = useActionState(apagar, { erro: false });

  if (!confirmando) {
    return (
      <button type="button" className={c.abrir} autoFocus={novo && desistiu} onClick={() => setConfirmando(true)}>
        {t.apagar}
      </button>
    );
  }

  return (
    <form action={acao} className={c.caixa} role="alertdialog" aria-labelledby={idDoTitulo}>
      <p id={idDoTitulo}>
        <strong>{t.titulo}</strong> {avisoDeApagar(t, { comConta, cancelaAssinatura })}
      </p>
      {baixarAntes && (
        <p>
          {t.baixar.antes}
          <a href="/casa/exportar/arquivo" download className={c.baixar}>
            {t.baixar.link}
          </a>
          {t.baixar.depois}
        </p>
      )}
      {estado.erro && (
        <p className={c.erro} role="alert">
          {t.erro}
        </p>
      )}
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
